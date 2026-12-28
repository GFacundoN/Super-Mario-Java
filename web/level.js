import { Player } from './player.js';
import { Platform } from './platform.js';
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
import { STAGES } from './stage.js';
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

/** Parte del mundo en la que está Mario. */
const Area = Object.freeze({ MAIN: 'MAIN', BONUS: 'BONUS', EXIT: 'EXIT' });

/**
 * Partida en curso, mundo por mundo (ver stage.js). Trabaja en pixeles del original, con la vista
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
    static UNDERGROUND_START_Y = 0x30;
    static PIPE_MARGIN = 3;
    static INTERVAL = 21;
    /** Lo que sigue sonando el conteo después del último punto. */
    static TICK_TAIL = 6;
    static DEATH_FRAMES = 190;
    static CLEAR_MUSIC_FRAMES = 340;
    static HURRY_JINGLE_FRAMES = 170;

    sounds = null;
    music = null;

    /** Mundo que sigue; un caño puede cambiarlo. */
    nextStage = 1;
    stage = STAGES[0];
    area = Area.MAIN;
    checkpointReached = false;
    tiles = null;
    player = null;
    enemies = [];
    platforms = [];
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
    brickCoinCol = -1;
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
        this.player.status = Player.SMALL;
        this.begin();
    }

    /** Pasa al mundo siguiente conservando puntaje, monedas, vidas y tamaño. */
    startNextStage() {
        this.stage = STAGES[this.nextStage++];
        this.checkpointReached = false;
        this.hidden1Up = true;
        this.begin();
    }

    hasNextStage() {
        return this.nextStage < STAGES.length;
    }

    getStageName() {
        return this.stage.name;
    }

    begin() {
        const start = this.checkpointReached ? this.stage.checkpointCol * 16 : 0;
        this.time = 400;
        this.timeCounter = 24;
        this.hurryFrames = 0;
        this.player.starTimer = 0;
        this.player.injuryTimer = 0;
        this.loadMain(start);
        this.player.place(start + Level.START_X, this.stage.underground ? Level.UNDERGROUND_START_Y : Level.GROUND_Y);
        this.mode = Mode.PLAYING;
        this.modeFrames = 0;
    }

    loadMain(camera) {
        this.area = Area.MAIN;
        this.tiles = new TileManager(this.stage.map, this.stage.underground === true);
        if (!this.hidden1Up) {
            this.tiles.set(this.stage.hiddenBlockCol, this.stage.hiddenBlockRow, TileManager.EMPTY);
        }
        this.clearObjects();
        this.cameraX = camera;
        this.originalCamera = camera;
        this.checkpointReached ||= camera >= this.stage.checkpointCol * 16;
        this.scrollLocked = false;
        this.placeGoal(this.stage.exitMap === undefined);
        this.platforms = (this.stage.platforms ?? []).map(([x, rising]) => new Platform(x, rising === 1));
        const spawns = this.stage.spawns;
        // Los que quedaron antes del borde derecho original no vuelven a aparecer
        while (this.nextSpawn < spawns.length && spawns[this.nextSpawn][0] * 16 < camera + Level.ORIGINAL_WIDTH - 1) {
            this.nextSpawn++;
        }
        this.spawnEnemies();
    }

    loadBonusRoom() {
        this.area = Area.BONUS;
        this.tiles = new TileManager(this.stage.bonusMap, true);
        this.clearObjects();
        this.cameraX = Math.trunc((this.tiles.getColumns() * TileManager.SIZE - Level.WIDTH) / 2);
        this.scrollLocked = true;
        this.placeGoal(false);
        this.player.place(24, 0x20);
    }

    loadExit() {
        this.area = Area.EXIT;
        this.tiles = new TileManager(this.stage.exitMap, false);
        this.clearObjects();
        this.cameraX = 0;
        this.originalCamera = 0;
        this.scrollLocked = false;
        this.placeGoal(true);
    }

    placeGoal(present) {
        this.flagPole = present ? new FlagPole(this.stage.flagCol) : null;
        this.castle = present ? new Castle(this, this.stage.castleCol) : null;
    }

    clearObjects() {
        this.enemies = [];
        this.platforms = [];
        this.fireballs[0] = null;
        this.fireballs[1] = null;
        this.powerUp = null;
        this.blockBumps = [];
        this.brickParticles = [];
        this.coinAnimations = [];
        this.floatingScores = [];
        this.nextSpawn = 0;
        this.brickCoinTimer = 0;
        this.brickCoinCol = -1;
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
                this.platforms.forEach(platform => platform.update());
                this.player.update(input);
                this.platforms.forEach(platform => this.player.landOn(platform));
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
                    const warp = this.stage.warps?.[this.player.getX() >> 4];
                    if (warp !== undefined) {
                        this.warpTo(warp);
                    } else {
                        this.loadBonusRoom();
                        this.setMode(Mode.ROOM_ENTRY);
                    }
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
                    this.leaveSidePipe();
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
        if (this.area !== Area.MAIN) {
            return;
        }
        const spawns = this.stage.spawns;
        const viewRight = this.cameraX + Level.WIDTH - 1;
        while (this.nextSpawn < spawns.length && spawns[this.nextSpawn][0] * 16 <= (viewRight + 48 & ~15)) {
            const spawn = spawns[this.nextSpawn++];
            const x = spawn[0] * 16;
            // Los grupos aparecen 48 px antes de su columna, como en el original
            const first = spawn[2] === 0 ? x : Math.max(x - 48, this.originalCamera + Level.ORIGINAL_WIDTH - 1);
            const type = spawn[3] === 0 ? Enemy.Type.GOOMBA : Enemy.Type.KOOPA;
            for (let i = 0; i < Math.max(1, spawn[2]); i++) {
                this.enemies.push(new Enemy(this, type, first + i * 24, spawn[1], spawn[3] >= 2, spawn[3] === 3));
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
            this.music.playMusic(this.time <= 100 ? MusicManager.UNDERGROUND_THEME_FAST : MusicManager.UNDERGROUND_THEME);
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
                if (this.brickCoinCol !== col) {
                    this.brickCoinCol = col;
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
        if (this.mode === Mode.PLAYING && this.area === Area.MAIN && (col === this.stage.bonusPipeCol || this.stage.warps?.[col] !== undefined)) {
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

    leaveSidePipe() {
        if (this.area === Area.BONUS) {
            this.loadMain((this.stage.returnPipeCol - Level.PIPE_MARGIN) * 16);
            this.climbOut(this.stage.returnPipeCol);
        } else {
            this.goOutside();
        }
    }

    warpTo(name) {
        const index = STAGES.findIndex(stage => stage.name === name);
        if (index < 0) {
            this.goOutside();
            return;
        }
        this.nextStage = index;
        this.music.stopMusic();
        this.setMode(Mode.FINISHED);
    }

    goOutside() {
        this.loadExit();
        this.climbOut(this.stage.exitPipeCol);
    }

    climbOut(pipeCol) {
        this.player.place(pipeCol * 16 + 8, 0xf0);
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
        const lastColumn = (this.tiles.getColumns() - 1) * TileManager.SIZE;
        this.cameraX = Math.min(lastColumn - Level.WIDTH, this.cameraX + Level.scrollAmount(pixels, previousX - this.cameraX - Level.EXTRA));
        this.originalCamera = Math.min(lastColumn - Level.ORIGINAL_WIDTH,
            this.originalCamera + Level.scrollAmount(pixels, previousX - this.originalCamera));
        if (this.area !== Area.MAIN) {
            return;
        }
        this.checkpointReached ||= this.originalCamera >= this.stage.checkpointCol * 16;
        if (this.hidden1Up && this.originalCamera + Level.ORIGINAL_WIDTH > this.stage.hiddenBlockCol * 16) {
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
        for (const platform of this.platforms) {
            platform.draw(ctx, this.cameraX);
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
