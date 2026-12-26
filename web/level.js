import { Player } from './player.js';
import { Enemy } from './enemy.js';
import { PowerUp } from './powerUp.js';
import { Fireball } from './fireball.js';
import { BlockBump } from './blockBump.js';
import { BrickParticle } from './brickParticle.js';
import { CoinAnimation } from './coinAnimation.js';
import { FloatingScore } from './floatingScore.js';
import { FlagPole } from './flagPole.js';
import { Castle } from './castle.js';
import { TileManager } from './tileManager.js';
import { Input } from './input.js';
import { SoundManager } from './soundManager.js';
import { MusicManager } from './musicManager.js';

/** El hueco de un ladrillo roto dura un cuadro, lo justo para golpear a quien esté encima. */
class BrokenBlock extends BlockBump {
    constructor(col, row) {
        super(col, row, TileManager.EMPTY);
    }

    update() {
    }

    isFinished() {
        return true;
    }
}

/** Qué está pasando con Mario; los modos de cambio congelan todo lo demás. */
const Mode = Object.freeze({
    PLAYING: 'PLAYING', GROWING: 'GROWING', SHRINKING: 'SHRINKING', FIRE_CHANGE: 'FIRE_CHANGE',
    DYING: 'DYING', FALLEN: 'FALLEN', PIPE_DOWN: 'PIPE_DOWN', ROOM_ENTRY: 'ROOM_ENTRY',
    PIPE_SIDE: 'PIPE_SIDE', PIPE_UP: 'PIPE_UP', FLAG_SLIDE: 'FLAG_SLIDE', CASTLE_WALK: 'CASTLE_WALK',
    TIME_BONUS: 'TIME_BONUS', CELEBRATION: 'CELEBRATION', FINISHED: 'FINISHED',
    DEAD: 'DEAD'
});

/**
 * Partida en el mundo 1-1. Trabaja en pixeles del original, con la vista
 * ensanchada a 16:9, y avanza un cuadro por llamada a update().
 */
export class Level {
    static Mode = Mode;

    static WIDTH = 427;
    static HEIGHT = 240;
    static ORIGINAL_WIDTH = 256;
    /** Lo que se agrega a cada lado de la pantalla original. */
    static EXTRA = (Level.WIDTH - Level.ORIGINAL_WIDTH) >> 1;

    static GROUND_Y = 0xb0;
    static START_X = 40;
    static MAX_CAMERA = 211 * 16 - Level.WIDTH;
    static MAX_ORIGINAL_CAMERA = 211 * 16 - Level.ORIGINAL_WIDTH;
    static CHECKPOINT_CAMERA = 80 * 16;
    static BONUS_PIPE_COL = 57;
    static EXIT_PIPE_CAMERA = 160 * 16;
    static HIDDEN_BLOCK_COL = 64;
    static FLAG_COL = 198;
    static CASTLE_COL = 202;
    static INTERVAL = 21;
    /** Lo que sigue sonando el conteo después del último punto. */
    static TICK_TAIL = 6;
    static DEATH_FRAMES = 190;
    static CLEAR_MUSIC_FRAMES = 340;
    static HURRY_JINGLE_FRAMES = 170;

    // {columna que lo activa, y inicial, cantidad (0 = uno solo en esa columna), 1 si es Koopa}
    static SPAWNS = [
        [22, 0xb8, 0, 0], [40, 0xb8, 0, 0], [54, 0xb8, 2, 0], [80, 0x38, 0, 0], [82, 0x38, 0, 0],
        [100, 0xb8, 2, 0], [107, 0xb8, 0, 1], [117, 0xb8, 2, 0], [127, 0xb8, 2, 0], [131, 0xb8, 2, 0],
        [177, 0xb8, 2, 0],
    ];

    sounds = null;
    music = null;

    tiles = null;
    player = null;
    enemies = [];
    fireballs = [null, null];
    powerUp = null;
    blockBumps = [];
    brickParticles = [];
    coinAnimations = [];
    floatingScores = [];
    flagPole = null;
    castle = null;

    mode = Mode.PLAYING;
    modeFrames = 0;
    cameraX = 0;
    originalCamera = 0;
    scrollLocked = false;
    frame = 0;
    intervalCounter = 0;
    nextSpawn = 0;
    brickCoinTimer = 0;
    brickCoinStarted = false;
    hidden1Up = true;
    clearFrames = 0;
    tickFrames = 0;
    hurryFrames = 0;

    score = 0;
    coins = 0;
    lives = 3;
    time = 0;
    timeCounter = 0;
    kills = 0;

    constructor(sounds, music) {
        this.sounds = sounds;
        this.music = music;
        this.player = new Player(this);
        this.start();
    }

    /** Empieza el nivel, desde el punto de control si Mario murió después de él. */
    start() {
        const start = this.originalCamera >= Level.CHECKPOINT_CAMERA && !this.tiles.isUnderground() ? Level.CHECKPOINT_CAMERA : 0;
        this.time = 400;
        this.timeCounter = 24;
        this.player.status = Player.SMALL;
        this.player.starTimer = 0;
        this.player.injuryTimer = 0;
        this.loadOverworld(start);
        this.player.place(start + Level.START_X, Level.GROUND_Y);
        this.mode = Mode.PLAYING;
        this.modeFrames = 0;
    }

    loadOverworld(camera) {
        this.tiles = new TileManager('map01.txt', false);
        if (!this.hidden1Up) {
            this.tiles.set(Level.HIDDEN_BLOCK_COL, 8, TileManager.EMPTY);
        }
        this.clearObjects();
        this.cameraX = camera;
        this.originalCamera = camera;
        this.scrollLocked = false;
        this.flagPole = new FlagPole(Level.FLAG_COL);
        this.castle = new Castle(this, Level.CASTLE_COL);
        // Los que quedaron antes del borde derecho original no vuelven a aparecer
        while (this.nextSpawn < Level.SPAWNS.length && Level.SPAWNS[this.nextSpawn][0] * 16 < camera + Level.ORIGINAL_WIDTH - 1) {
            this.nextSpawn++;
        }
        this.spawnEnemies();
    }

    loadBonusRoom() {
        this.tiles = new TileManager('map01_bonus.txt', true);
        this.clearObjects();
        this.cameraX = Math.trunc((this.tiles.getColumns() * TileManager.SIZE - Level.WIDTH) / 2);
        this.scrollLocked = true;
        this.flagPole = null;
        this.castle = null;
        this.player.place(24, 0x20);
    }

    clearObjects() {
        this.enemies = [];
        this.fireballs[0] = null;
        this.fireballs[1] = null;
        this.powerUp = null;
        this.blockBumps = [];
        this.brickParticles = [];
        this.coinAnimations = [];
        this.floatingScores = [];
        this.nextSpawn = 0;
        this.brickCoinTimer = 0;
        this.brickCoinStarted = false;
    }

    // ------------------------------------------------------------- por cuadro

    update(input) {
        this.frame++;
        this.modeFrames++;
        if (!this.isFrozen()) {
            this.tickTimers();
        }
        this.updatePlayer(input);
        if (this.mode === Mode.DEAD || this.mode === Mode.FINISHED) {
            return;
        }
        this.player.updateFire(this.mode === Mode.PLAYING ? input : Input.NONE);
        if (!this.isFrozen()) {
            this.updateFireballs();
            this.spawnEnemies();
        }
        this.updateEnemies();
        if (this.powerUp !== null) {
            this.powerUp.update();
            if (this.powerUp.isRemoved()) {
                this.powerUp = null;
            }
        }
        if (!this.isFrozen()) {
            this.updateBlocks();
            this.updateTime();
        }
        for (const coin of this.coinAnimations) {
            coin.update(this.frame);
        }
        this.coinAnimations = this.coinAnimations.filter(item => !item.isFinished());
        for (const floating of this.floatingScores) {
            floating.update();
        }
        this.floatingScores = this.floatingScores.filter(item => !item.isFinished());
        this.player.updateFrame();
        this.updateMusic();
    }

    tickTimers() {
        const interval = --this.intervalCounter < 0;
        if (interval) {
            this.intervalCounter = Level.INTERVAL - 1;
            this.brickCoinTimer = Math.max(0, this.brickCoinTimer - 1);
            for (const enemy of this.enemies) {
                enemy.tickInterval();
            }
        }
        this.player.tickTimers(interval);
    }

    updatePlayer(input) {
        switch (this.mode) {
            case Mode.PLAYING:
                this.player.update(input);
                if (this.player.getY() >= 256) {
                    this.setMode(Mode.FALLEN);
                    this.loseMusic();
                }
                break;
            case Mode.GROWING:
            case Mode.SHRINKING:
            case Mode.FIRE_CHANGE:
                if (this.modeFrames >= (this.mode === Mode.GROWING ? 59 : this.mode === Mode.SHRINKING ? 55 : 63)) {
                    this.setMode(Mode.PLAYING);
                }
                break;
            case Mode.DYING:
                if (this.modeFrames > 15 && this.player.getY() < 256) {
                    this.player.updateDying();
                }
                this.finishDeath();
                break;
            case Mode.FALLEN:
                this.finishDeath();
                break;
            case Mode.PIPE_DOWN:
                this.player.moveY(1);
                if (this.modeFrames >= 0x30) {
                    this.loadBonusRoom();
                    this.setMode(Mode.ROOM_ENTRY);
                }
                break;
            case Mode.ROOM_ENTRY:
                this.player.update(Input.NONE);
                if (this.player.getY() >= 0x30) {
                    this.setMode(Mode.PLAYING);
                }
                break;
            case Mode.PIPE_SIDE:
                this.player.updateSidePipe();
                if (this.modeFrames >= 0xa0) {
                    this.leaveBonusRoom();
                }
                break;
            case Mode.PIPE_UP:
                this.player.moveY(-1);
                if (this.player.getY() < 0x91) {
                    this.player.behind = false;
                    this.setMode(Mode.PLAYING);
                }
                break;
            default:
                this.updateEnding();
                break;
        }
    }

    updateEnding() {
        if (this.tickFrames > 0 && --this.tickFrames === 0) {
            this.sounds.stopSound(SoundManager.TICK);
        }
        switch (this.mode) {
            case Mode.FLAG_SLIDE:
                this.player.update(this.player.getY() < 0x9e ? Input.HOLD_DOWN : Input.NONE);
                if (this.flagPole.slide(this.player.getY())) {
                    this.addPoints(this.flagPole.getScore());
                    this.setMode(Mode.CASTLE_WALK);
                }
                break;
            case Mode.CASTLE_WALK:
                this.player.update(Input.WALK_RIGHT);
                if (this.player.getY() >= 0xae && this.scrollLocked) {
                    this.scrollLocked = false;
                    this.play(SoundManager.STAGE_CLEAR);
                    this.clearFrames = 0;
                }
                if (this.player.isRightBlocked() && !this.scrollLocked) {
                    this.player.behind = true;
                    this.castle.prepareFireworks(this.time);
                    this.setMode(Mode.TIME_BONUS);
                }
                break;
            case Mode.TIME_BONUS:
                if (this.time === 0) {
                    this.setMode(Mode.CELEBRATION);
                } else {
                    this.time--;
                    this.addPoints(50);
                    if ((this.frame & 7) === 4 && this.tickFrames === 0) {
                        this.play(SoundManager.TICK);
                        this.tickFrames = Level.TICK_TAIL;
                    } else if (this.tickFrames > 0) {
                        this.tickFrames = Level.TICK_TAIL;
                    }
                }
                break;
            case Mode.CELEBRATION:
                if (!this.castle.celebrate()) {
                    this.modeFrames = 0;
                } else if (this.modeFrames >= 6 * Level.INTERVAL && this.clearFrames >= Level.CLEAR_MUSIC_FRAMES) {
                    this.setMode(Mode.FINISHED);
                }
                break;
            default:
                break;
        }
        this.clearFrames++;
    }

    finishDeath() {
        if (this.modeFrames >= Level.DEATH_FRAMES) {
            this.lives--;
            this.setMode(Mode.DEAD);
        }
    }

    updateFireballs() {
        for (let i = 0; i < this.fireballs.length; i++) {
            if (this.fireballs[i] !== null) {
                this.fireballs[i].update();
                if (this.fireballs[i].isRemoved()) {
                    this.fireballs[i] = null;
                }
            }
        }
    }

    /** Los enemigos aparecen caminando justo antes de entrar en la vista. */
    spawnEnemies() {
        if (this.tiles.isUnderground()) {
            return;
        }
        const viewRight = this.cameraX + Level.WIDTH - 1;
        while (this.nextSpawn < Level.SPAWNS.length && Level.SPAWNS[this.nextSpawn][0] * 16 <= (viewRight + 48 & ~15)) {
            const spawn = Level.SPAWNS[this.nextSpawn++];
            const x = spawn[0] * 16;
            // Los grupos aparecen 48 px antes de su columna, como en el original
            const first = spawn[2] === 0 ? x : Math.max(x - 48, this.originalCamera + Level.ORIGINAL_WIDTH - 1);
            const type = spawn[3] === 1 ? Enemy.Type.KOOPA : Enemy.Type.GOOMBA;
            for (let i = 0; i < Math.max(1, spawn[2]); i++) {
                this.enemies.push(new Enemy(this, type, first + i * 24, spawn[1]));
            }
        }
    }

    updateEnemies() {
        for (const enemy of this.enemies) {
            if (!enemy.isRemoved()) {
                enemy.update();
            }
        }
        this.enemies = this.enemies.filter(item => !item.isRemoved());
    }

    updateBlocks() {
        for (const bump of this.blockBumps) {
            bump.update();
            if (bump.isFinished()) {
                this.tiles.set(bump.col, bump.row, bump.tile);
            }
        }
        this.blockBumps = this.blockBumps.filter(item => !item.isFinished());
        for (const particle of this.brickParticles) {
            particle.update();
        }
        this.brickParticles = this.brickParticles.filter(item => !item.isFinished());
    }

    updateTime() {
        if (this.mode !== Mode.PLAYING || this.player.getY() >= 256 || --this.timeCounter > 0) {
            return;
        }
        this.timeCounter = 24;
        if (this.time === 0) {
            this.player.status = Player.SMALL;
            this.killPlayer();
            return;
        }
        this.time--;
        if (this.time === 100) {
            this.music.stopMusic();
            this.play(SoundManager.HURRY_UP);
            this.hurryFrames = Level.HURRY_JINGLE_FRAMES;
        }
    }

    updateMusic() {
        if (this.hurryFrames > 0) {
            this.hurryFrames--;
            return;
        }
        switch (this.mode) {
            case Mode.DYING:
            case Mode.FALLEN:
            case Mode.FLAG_SLIDE:
            case Mode.CASTLE_WALK:
            case Mode.TIME_BONUS:
            case Mode.CELEBRATION:
                return;
            default:
                break;
        }
        if (this.player.starTimer >= 4) {
            this.music.playMusic(MusicManager.STAR_THEME);
        } else if (this.tiles.isUnderground()) {
            this.music.playMusic(MusicManager.UNDERGROUND_THEME);
        } else {
            this.music.playMusic(this.time <= 100 ? MusicManager.GROUND_THEME_FAST : MusicManager.GROUND_THEME);
        }
    }

    // ---------------------------------------------------------------- eventos

    setMode(newMode) {
        this.mode = newMode;
        this.modeFrames = 0;
    }

    /**
     * Golpe con la cabeza a un bloque. Devuelve true si lo rompió.
     */
    hitBlock(col, row) {
        const tile = this.tiles.at(col, row);
        const x = col * 16;
        const y = row * 16;
        if (tile === TileManager.BRICK && !this.player.isSmall()) {
            this.tiles.set(col, row, TileManager.BUMPING);
            this.blockBumps.push(new BrokenBlock(col, row));
            this.brickParticles.push(new BrickParticle(x, y, -1, -6));
            this.brickParticles.push(new BrickParticle(x + 8, y, 1, -6));
            this.brickParticles.push(new BrickParticle(x, y + 8, -1, -4));
            this.brickParticles.push(new BrickParticle(x + 8, y + 8, 1, -4));
            this.play(SoundManager.BRICK_BREAK);
            this.addPoints(50);
            return true;
        }

        let result = tile === TileManager.BRICK ? TileManager.BRICK : TileManager.USED;
        this.play(SoundManager.BUMP);
        switch (tile) {
            case TileManager.QUESTION_COIN:
                this.popCoin(x, y);
                break;
            case TileManager.BRICK_COINS:
                if (!this.brickCoinStarted) {
                    this.brickCoinStarted = true;
                    this.brickCoinTimer = 11;
                }
                if (this.brickCoinTimer > 0) {
                    result = TileManager.BRICK_COINS;
                }
                this.popCoin(x, y);
                break;
            case TileManager.QUESTION_POWER_UP:
                this.release(this.player.isSmall() ? PowerUp.Type.MUSHROOM : PowerUp.Type.FIRE_FLOWER, x, y);
                break;
            case TileManager.BRICK_STAR:
                this.release(PowerUp.Type.STAR, x, y);
                break;
            case TileManager.HIDDEN_1UP:
                this.release(PowerUp.Type.ONE_UP, x, y);
                break;
            default:
                break;
        }
        this.tiles.set(col, row, TileManager.BUMPING);
        this.blockBumps.push(new BlockBump(col, row, result));
        return false;
    }

    release(type, x, y) {
        this.powerUp = new PowerUp(this, type, x, y);
        this.play(SoundManager.ITEM_APPEAR);
    }

    popCoin(x, y) {
        this.coinAnimations.push(new CoinAnimation(x, y));
        this.addCoin();
    }

    takeCoin(x, y) {
        this.tiles.set(x >> 4, y >> 4, TileManager.EMPTY);
        this.addCoin();
    }

    addCoin() {
        this.play(SoundManager.COIN);
        this.coins++;
        if (this.coins === 100) {
            this.coins = 0;
            this.addLife();
        }
        this.addPoints(200);
    }

    addLife() {
        this.lives++;
        this.play(SoundManager.ONE_UP);
    }

    collect(item) {
        const x = item.getX() - this.cameraX;
        if (item.type === PowerUp.Type.ONE_UP) {
            this.floatingScores.push(new FloatingScore(11, x, item.getY()));
            this.addLife();
            return;
        }
        this.floatingScores.push(new FloatingScore(6, x, item.getY()));
        this.addPoints(1000);
        this.play(SoundManager.POWER_UP);
        if (item.type === PowerUp.Type.STAR) {
            this.player.starTimer = 35;
        } else if (this.player.status === Player.SMALL) {
            this.player.status = Player.SUPER;
            this.player.state = Player.GROUND;
            this.setMode(Mode.GROWING);
        } else if (this.player.status === Player.SUPER) {
            this.player.status = Player.FIRE;
            this.player.state = Player.GROUND;
            this.setMode(Mode.FIRE_CHANGE);
        }
    }

    hurtPlayer() {
        if (this.player.isSmall()) {
            this.killPlayer();
            return;
        }
        this.player.status = Player.SMALL;
        this.player.injuryTimer = 8;
        this.player.state = Player.JUMPING;
        this.play(SoundManager.PIPE_POWER_DOWN);
        this.setMode(Mode.SHRINKING);
    }

    killPlayer() {
        this.player.startDying();
        this.setMode(Mode.DYING);
        this.loseMusic();
    }

    loseMusic() {
        this.hurryFrames = 0;
        this.sounds.stopAllSounds();
        this.music.stopMusic();
        this.play(SoundManager.DEATH);
    }

    /** Premio de la escala de enemigos encadenados. */
    addScore(index, enemy) {
        const i = Math.min(index, FloatingScore.LABELS.length - 1);
        this.floatingScores.push(new FloatingScore(i, enemy.getX() - this.cameraX, enemy.getY()));
        if (i === FloatingScore.LABELS.length - 1) {
            this.addLife();
        } else {
            this.addPoints(Number(FloatingScore.LABELS[i]));
        }
    }

    countKill() {
        this.kills++;
    }

    addPoints(points) {
        this.score = Math.min(999999, this.score + points);
    }

    throwFireball(slot, x, y, toRight) {
        if (this.fireballs[slot] !== null) {
            return false;
        }
        this.fireballs[slot] = new Fireball(this, x, y, toRight);
        this.play(SoundManager.FIREBALL);
        return true;
    }

    enterPipe(col) {
        if (this.mode === Mode.PLAYING && col === Level.BONUS_PIPE_COL && !this.tiles.isUnderground()) {
            this.player.behind = true;
            this.play(SoundManager.PIPE_POWER_DOWN);
            this.setMode(Mode.PIPE_DOWN);
        }
    }

    enterSidePipe() {
        if (this.mode === Mode.PLAYING) {
            this.player.behind = true;
            this.play(SoundManager.PIPE_POWER_DOWN);
            this.setMode(Mode.PIPE_SIDE);
        }
    }

    leaveBonusRoom() {
        this.loadOverworld(Level.EXIT_PIPE_CAMERA);
        this.player.place(Level.EXIT_PIPE_CAMERA + 56, 0xf0);
        this.player.behind = true;
        this.setMode(Mode.PIPE_UP);
    }

    touchPole(playerY) {
        if (this.mode !== Mode.PLAYING) {
            return;
        }
        this.player.facing = Player.RIGHT;
        this.scrollLocked = true;
        this.flagPole.touch(playerY);
        this.hurryFrames = 0;
        this.sounds.stopAllSounds();
        this.music.stopMusic();
        this.play(SoundManager.FLAGPOLE);
        this.setMode(Mode.FLAG_SLIDE);
    }

    /** Avanza la vista y, por separado, la cámara que tendría la pantalla original. */
    scroll(pixels, previousX) {
        this.cameraX = Math.min(Level.MAX_CAMERA, this.cameraX + Level.scrollAmount(pixels, previousX - this.cameraX - Level.EXTRA));
        this.originalCamera = Math.min(Level.MAX_ORIGINAL_CAMERA,
            this.originalCamera + Level.scrollAmount(pixels, previousX - this.originalCamera));
        if (this.hidden1Up && this.originalCamera + Level.ORIGINAL_WIDTH > Level.HIDDEN_BLOCK_COL * 16) {
            this.hidden1Up = false;
        }
    }

    static scrollAmount(pixels, screenX) {
        if (screenX < 0x50) {
            return 0;
        }
        return pixels >= 2 && screenX < 0x70 ? pixels - 1 : pixels;
    }

    /** Suma con tope de velocidad; velocidades y gravedad en 1/256 de pixel. */
    static applyGravity(speed, gravity, max) {
        const result = speed + gravity;
        return result >> 8 >= max && (result & 0xff) >= 0x80 ? max << 8 : result;
    }

    /** El sonido del conteo es continuo: en pausa se corta y al seguir vuelve a empezar. */
    silenceTick() {
        if (this.tickFrames > 0) {
            this.tickFrames = 0;
            this.sounds.stopSound(SoundManager.TICK);
        }
    }

    play(sound) {
        this.sounds.playSound(sound);
    }

    // ----------------------------------------------------------------- dibujo

    draw(ctx) {
        this.tiles.drawBackground(ctx, this.cameraX, Level.WIDTH, Level.HEIGHT);
        if (this.castle !== null) {
            this.castle.drawFlag(ctx, this.cameraX);
        }
        if (this.powerUp !== null && this.powerUp.isRising()) {
            this.powerUp.draw(ctx, this.cameraX);
        }
        if (this.player.behind) {
            this.player.draw(ctx, this.cameraX);
        }
        if (this.castle !== null) {
            this.castle.draw(ctx, this.cameraX);
        }
        this.tiles.draw(ctx, this.cameraX, Level.WIDTH, this.frame);
        if (this.flagPole !== null) {
            this.flagPole.draw(ctx, this.cameraX);
        }
        for (const bump of this.blockBumps) {
            this.tiles.drawTile(ctx, bump.tile, bump.col * 16 - this.cameraX, bump.getY(), this.frame);
        }
        if (this.powerUp !== null && !this.powerUp.isRising()) {
            this.powerUp.draw(ctx, this.cameraX);
        }
        for (const enemy of this.enemies) {
            enemy.draw(ctx, this.cameraX);
        }
        for (const fireball of this.fireballs) {
            if (fireball !== null) {
                fireball.draw(ctx, this.cameraX);
            }
        }
        for (const particle of this.brickParticles) {
            particle.draw(ctx, this.cameraX, this.frame);
        }
        for (const coin of this.coinAnimations) {
            coin.draw(ctx, this.cameraX, this.frame);
        }
        if (this.castle !== null) {
            this.castle.drawFireworks(ctx, this.cameraX);
        }
        if (!this.player.behind) {
            this.player.draw(ctx, this.cameraX);
        }
        for (const floating of this.floatingScores) {
            floating.draw(ctx);
        }
    }

    // --------------------------------------------------------------- consultas

    /** Durante un cambio de tamaño o la muerte se detienen enemigos, objetos y tiempo. */
    isFrozen() {
        return this.mode === Mode.GROWING || this.mode === Mode.SHRINKING || this.mode === Mode.FIRE_CHANGE || this.mode === Mode.DYING;
    }

    /** Paso de la animación de crecer o achicarse; negativo antes de empezar. */
    getSizeChangeStep() {
        const start = this.mode === Mode.GROWING ? 7 : 15;
        return this.modeFrames < start ? -1 : (this.modeFrames - start) >> 2;
    }

    getTiles() {
        return this.tiles;
    }

    getPlayer() {
        return this.player;
    }

    getEnemies() {
        return this.enemies;
    }

    getPowerUp() {
        return this.powerUp;
    }

    getMode() {
        return this.mode;
    }

    getCameraX() {
        return this.cameraX;
    }

    isScrollLocked() {
        return this.scrollLocked;
    }

    getFrame() {
        return this.frame;
    }

    getScore() {
        return this.score;
    }

    getCoins() {
        return this.coins;
    }

    getLives() {
        return this.lives;
    }

    getTime() {
        return this.time;
    }

    getKills() {
        return this.kills;
    }
}
