package Main;

import Entity.BlockBump;
import Entity.BrickParticle;
import Entity.Castle;
import Entity.CoinAnimation;
import Entity.Enemy;
import Entity.Fireball;
import Entity.FlagPole;
import Entity.FloatingScore;
import Entity.Platform;
import Entity.Player;
import Entity.PowerUp;
import tile.TileManager;

import java.awt.Graphics2D;
import java.util.ArrayList;
import java.util.List;

/**
 * Partida en el mundo 1-1. Trabaja en pixeles del original, con la vista
 * ensanchada a 16:9, y avanza un cuadro por llamada a update().
 */
public class Level {

    public static final int WIDTH = 427;
    public static final int HEIGHT = 240;
    private static final int ORIGINAL_WIDTH = 256;
    /** Lo que se agrega a cada lado de la pantalla original. */
    public static final int EXTRA = (WIDTH - ORIGINAL_WIDTH) / 2;

    /** Qué está pasando con Mario; los modos de cambio congelan todo lo demás. */
    public enum Mode {
        PLAYING, GROWING, SHRINKING, FIRE_CHANGE, DYING, FALLEN,
        PIPE_DOWN, ROOM_ENTRY, PIPE_SIDE, PIPE_UP, FLAG_SLIDE, CASTLE_WALK, TIME_BONUS, CELEBRATION, FINISHED, DEAD
    }

    private static final int GROUND_Y = 0xb0;
    private static final int START_X = 40;
    private static final int UNDERGROUND_START_Y = 0x30;
    private static final int PIPE_MARGIN = 3;
    private static final int INTERVAL = 21;
    /** Lo que sigue sonando el conteo después del último punto. */
    private static final int TICK_TAIL = 6;
    private static final int DEATH_FRAMES = 190;
    private static final int CLEAR_MUSIC_FRAMES = 340;
    private static final int HURRY_JINGLE_FRAMES = 170;

    private enum Area { MAIN, BONUS, EXIT }

    private final SoundManager sounds;
    private final MusicManager music;

    private int nextStage = 1;
    private Stage stage = Stage.ALL[0];
    private Area area = Area.MAIN;
    private boolean checkpointReached;
    private TileManager tiles;
    private final Player player;
    private final List<Enemy> enemies = new ArrayList<>();
    private final List<Platform> platforms = new ArrayList<>();
    private final Fireball[] fireballs = new Fireball[2];
    private PowerUp powerUp;
    private final List<BlockBump> blockBumps = new ArrayList<>();
    private final List<BrickParticle> brickParticles = new ArrayList<>();
    private final List<CoinAnimation> coinAnimations = new ArrayList<>();
    private final List<FloatingScore> floatingScores = new ArrayList<>();
    private FlagPole flagPole;
    private Castle castle;

    private Mode mode = Mode.PLAYING;
    private int modeFrames;
    private int cameraX;
    private int originalCamera;
    private boolean scrollLocked;
    private int frame;
    private int intervalCounter;
    private int nextSpawn;
    private int brickCoinTimer;
    private int brickCoinCol = -1;
    private boolean hidden1Up = true;
    private int clearFrames;
    private int tickFrames;
    private int hurryFrames;

    private int score;
    private int coins;
    private int lives = 3;
    private int time;
    private int timeCounter;
    private int kills;

    public Level(SoundManager sounds, MusicManager music) {
        this.sounds = sounds;
        this.music = music;
        this.player = new Player(this);
        start();
    }

    /** Empieza el nivel, desde el punto de control si Mario murió después de él. */
    public void start() {
        player.status = Player.SMALL;
        begin();
    }

    /** Pasa al mundo siguiente conservando puntaje, monedas, vidas y tamaño. */
    public void startNextStage() {
        stage = Stage.ALL[nextStage++];
        checkpointReached = false;
        hidden1Up = true;
        begin();
    }

    public boolean hasNextStage() {
        return nextStage < Stage.ALL.length;
    }

    public String getStageName() {
        return stage.name;
    }

    private void begin() {
        int start = checkpointReached ? stage.checkpointCol * 16 : 0;
        time = 400;
        timeCounter = 24;
        hurryFrames = 0;
        player.starTimer = 0;
        player.injuryTimer = 0;
        loadMain(start);
        player.place(start + START_X, stage.underground ? UNDERGROUND_START_Y : GROUND_Y);
        mode = Mode.PLAYING;
        modeFrames = 0;
    }

    private void loadMain(int camera) {
        area = Area.MAIN;
        tiles = new TileManager(stage.map, stage.underground);
        if (!hidden1Up) {
            tiles.set(stage.hiddenBlockCol, stage.hiddenBlockRow, TileManager.EMPTY);
        }
        clearObjects();
        cameraX = camera;
        originalCamera = camera;
        checkpointReached |= camera >= stage.checkpointCol * 16;
        scrollLocked = false;
        placeGoal(stage.exitMap == null);
        for (int[] platform : stage.platforms) {
            platforms.add(new Platform(platform[0], platform[1] == 1));
        }
        // Los que quedaron antes del borde derecho original no vuelven a aparecer
        while (nextSpawn < stage.spawns.length && stage.spawns[nextSpawn][0] * 16 < camera + ORIGINAL_WIDTH - 1) {
            nextSpawn++;
        }
        spawnEnemies();
    }

    private void loadBonusRoom() {
        area = Area.BONUS;
        tiles = new TileManager(stage.bonusMap, true);
        clearObjects();
        cameraX = (tiles.getColumns() * TileManager.SIZE - WIDTH) / 2;
        scrollLocked = true;
        placeGoal(false);
        player.place(24, 0x20);
    }

    private void loadExit() {
        area = Area.EXIT;
        tiles = new TileManager(stage.exitMap, false);
        clearObjects();
        cameraX = 0;
        originalCamera = 0;
        scrollLocked = false;
        placeGoal(true);
    }

    private void placeGoal(boolean present) {
        flagPole = present ? new FlagPole(stage.flagCol) : null;
        castle = present ? new Castle(this, stage.castleCol) : null;
    }

    private void clearObjects() {
        enemies.clear();
        platforms.clear();
        fireballs[0] = null;
        fireballs[1] = null;
        powerUp = null;
        blockBumps.clear();
        brickParticles.clear();
        coinAnimations.clear();
        floatingScores.clear();
        nextSpawn = 0;
        brickCoinTimer = 0;
        brickCoinCol = -1;
    }

    // ------------------------------------------------------------- por cuadro

    public void update(Input input) {
        frame++;
        modeFrames++;
        if (!isFrozen()) {
            tickTimers();
        }
        updatePlayer(input);
        if (mode == Mode.DEAD || mode == Mode.FINISHED) {
            return;
        }
        player.updateFire(mode == Mode.PLAYING ? input : Input.NONE);
        if (!isFrozen()) {
            updateFireballs();
            spawnEnemies();
        }
        updateEnemies();
        if (powerUp != null) {
            powerUp.update();
            if (powerUp.isRemoved()) {
                powerUp = null;
            }
        }
        if (!isFrozen()) {
            updateBlocks();
            updateTime();
        }
        for (CoinAnimation coin : coinAnimations) {
            coin.update(frame);
        }
        coinAnimations.removeIf(CoinAnimation::isFinished);
        for (FloatingScore floating : floatingScores) {
            floating.update();
        }
        floatingScores.removeIf(FloatingScore::isFinished);
        player.updateFrame();
        updateMusic();
    }

    private void tickTimers() {
        boolean interval = --intervalCounter < 0;
        if (interval) {
            intervalCounter = INTERVAL - 1;
            brickCoinTimer = Math.max(0, brickCoinTimer - 1);
            for (Enemy enemy : enemies) {
                enemy.tickInterval();
            }
        }
        player.tickTimers(interval);
    }

    private void updatePlayer(Input input) {
        switch (mode) {
            case PLAYING:
                platforms.forEach(Platform::update);
                player.update(input);
                platforms.forEach(player::landOn);
                if (player.getY() >= 256) {
                    setMode(Mode.FALLEN);
                    loseMusic();
                }
                break;
            case GROWING:
            case SHRINKING:
            case FIRE_CHANGE:
                if (modeFrames >= (mode == Mode.GROWING ? 59 : mode == Mode.SHRINKING ? 55 : 63)) {
                    setMode(Mode.PLAYING);
                }
                break;
            case DYING:
                if (modeFrames > 15 && player.getY() < 256) {
                    player.updateDying();
                }
                finishDeath();
                break;
            case FALLEN:
                finishDeath();
                break;
            case PIPE_DOWN:
                player.moveY(1);
                if (modeFrames >= 0x30) {
                    String warp = stage.warpAt(player.getX() >> 4);
                    if (warp != null) {
                        warpTo(warp);
                    } else {
                        loadBonusRoom();
                        setMode(Mode.ROOM_ENTRY);
                    }
                }
                break;
            case ROOM_ENTRY:
                player.update(Input.NONE);
                if (player.getY() >= 0x30) {
                    setMode(Mode.PLAYING);
                }
                break;
            case PIPE_SIDE:
                player.updateSidePipe();
                if (modeFrames >= 0xa0) {
                    leaveSidePipe();
                }
                break;
            case PIPE_UP:
                player.moveY(-1);
                if (player.getY() < 0x91) {
                    player.behind = false;
                    setMode(Mode.PLAYING);
                }
                break;
            default:
                updateEnding();
                break;
        }
    }

    private void updateEnding() {
        if (tickFrames > 0 && --tickFrames == 0) {
            sounds.stopSound(SoundManager.TICK);
        }
        switch (mode) {
            case FLAG_SLIDE:
                player.update(player.getY() < 0x9e ? Input.HOLD_DOWN : Input.NONE);
                if (flagPole.slide(player.getY())) {
                    addPoints(flagPole.getScore());
                    setMode(Mode.CASTLE_WALK);
                }
                break;
            case CASTLE_WALK:
                player.update(Input.WALK_RIGHT);
                if (player.getY() >= 0xae && scrollLocked) {
                    scrollLocked = false;
                    play(SoundManager.STAGE_CLEAR);
                    clearFrames = 0;
                }
                if (player.isRightBlocked() && !scrollLocked) {
                    player.behind = true;
                    castle.prepareFireworks(time);
                    setMode(Mode.TIME_BONUS);
                }
                break;
            case TIME_BONUS:
                if (time == 0) {
                    setMode(Mode.CELEBRATION);
                } else {
                    time--;
                    addPoints(50);
                    if ((frame & 7) == 4 && tickFrames == 0) {
                        play(SoundManager.TICK);
                        tickFrames = TICK_TAIL;
                    } else if (tickFrames > 0) {
                        tickFrames = TICK_TAIL;
                    }
                }
                break;
            case CELEBRATION:
                if (!castle.celebrate()) {
                    modeFrames = 0;
                } else if (modeFrames >= 6 * INTERVAL && clearFrames >= CLEAR_MUSIC_FRAMES) {
                    setMode(Mode.FINISHED);
                }
                break;
            default:
                break;
        }
        clearFrames++;
    }

    private void finishDeath() {
        if (modeFrames >= DEATH_FRAMES) {
            lives--;
            setMode(Mode.DEAD);
        }
    }

    private void updateFireballs() {
        for (int i = 0; i < fireballs.length; i++) {
            if (fireballs[i] != null) {
                fireballs[i].update();
                if (fireballs[i].isRemoved()) {
                    fireballs[i] = null;
                }
            }
        }
    }

    /** Los enemigos aparecen caminando justo antes de entrar en la vista. */
    private void spawnEnemies() {
        if (area != Area.MAIN) {
            return;
        }
        int viewRight = cameraX + WIDTH - 1;
        while (nextSpawn < stage.spawns.length && stage.spawns[nextSpawn][0] * 16 <= (viewRight + 48 & ~15)) {
            int[] spawn = stage.spawns[nextSpawn++];
            int x = spawn[0] * 16;
            // Los grupos aparecen 48 px antes de su columna, como en el original
            int first = spawn[2] == 0 ? x : Math.max(x - 48, originalCamera + ORIGINAL_WIDTH - 1);
            Enemy.Type type = spawn[3] == 0 ? Enemy.Type.GOOMBA : Enemy.Type.KOOPA;
            for (int i = 0; i < Math.max(1, spawn[2]); i++) {
                enemies.add(new Enemy(this, type, first + i * 24, spawn[1], spawn[3] >= 2, spawn[3] == 3));
            }
        }
    }

    private void updateEnemies() {
        for (Enemy enemy : enemies) {
            if (!enemy.isRemoved()) {
                enemy.update();
            }
        }
        enemies.removeIf(Enemy::isRemoved);
    }

    private void updateBlocks() {
        for (BlockBump bump : blockBumps) {
            bump.update();
            if (bump.isFinished()) {
                tiles.set(bump.col, bump.row, bump.tile);
            }
        }
        blockBumps.removeIf(BlockBump::isFinished);
        for (BrickParticle particle : brickParticles) {
            particle.update();
        }
        brickParticles.removeIf(BrickParticle::isFinished);
    }

    private void updateTime() {
        if (mode != Mode.PLAYING || player.getY() >= 256 || --timeCounter > 0) {
            return;
        }
        timeCounter = 24;
        if (time == 0) {
            player.status = Player.SMALL;
            killPlayer();
            return;
        }
        time--;
        if (time == 100) {
            music.stopMusic();
            play(SoundManager.HURRY_UP);
            hurryFrames = HURRY_JINGLE_FRAMES;
        }
    }

    private void updateMusic() {
        if (hurryFrames > 0) {
            hurryFrames--;
            return;
        }
        switch (mode) {
            case DYING:
            case FALLEN:
            case FLAG_SLIDE:
            case CASTLE_WALK:
            case TIME_BONUS:
            case CELEBRATION:
                return;
            default:
                break;
        }
        if (player.starTimer >= 4) {
            music.playMusic(MusicManager.STAR_THEME);
        } else if (tiles.isUnderground()) {
            music.playMusic(time <= 100 ? MusicManager.UNDERGROUND_THEME_FAST : MusicManager.UNDERGROUND_THEME);
        } else {
            music.playMusic(time <= 100 ? MusicManager.GROUND_THEME_FAST : MusicManager.GROUND_THEME);
        }
    }

    // ---------------------------------------------------------------- eventos

    private void setMode(Mode newMode) {
        mode = newMode;
        modeFrames = 0;
    }

    /**
     * Golpe con la cabeza a un bloque. Devuelve true si lo rompió.
     */
    public boolean hitBlock(int col, int row) {
        char tile = tiles.at(col, row);
        int x = col * 16;
        int y = row * 16;
        if (tile == TileManager.BRICK && !player.isSmall()) {
            tiles.set(col, row, TileManager.BUMPING);
            blockBumps.add(new BrokenBlock(col, row));
            brickParticles.add(new BrickParticle(x, y, -1, -6));
            brickParticles.add(new BrickParticle(x + 8, y, 1, -6));
            brickParticles.add(new BrickParticle(x, y + 8, -1, -4));
            brickParticles.add(new BrickParticle(x + 8, y + 8, 1, -4));
            play(SoundManager.BRICK_BREAK);
            addPoints(50);
            return true;
        }

        char result = tile == TileManager.BRICK ? TileManager.BRICK : TileManager.USED;
        play(SoundManager.BUMP);
        switch (tile) {
            case TileManager.QUESTION_COIN:
                popCoin(x, y);
                break;
            case TileManager.BRICK_COINS:
                if (brickCoinCol != col) {
                    brickCoinCol = col;
                    brickCoinTimer = 11;
                }
                if (brickCoinTimer > 0) {
                    result = TileManager.BRICK_COINS;
                }
                popCoin(x, y);
                break;
            case TileManager.QUESTION_POWER_UP:
                release(player.isSmall() ? PowerUp.Type.MUSHROOM : PowerUp.Type.FIRE_FLOWER, x, y);
                break;
            case TileManager.BRICK_STAR:
                release(PowerUp.Type.STAR, x, y);
                break;
            case TileManager.HIDDEN_1UP:
                release(PowerUp.Type.ONE_UP, x, y);
                break;
            default:
                break;
        }
        tiles.set(col, row, TileManager.BUMPING);
        blockBumps.add(new BlockBump(col, row, result));
        return false;
    }

    /** El hueco de un ladrillo roto dura un cuadro, lo justo para golpear a quien esté encima. */
    private static class BrokenBlock extends BlockBump {
        BrokenBlock(int col, int row) {
            super(col, row, TileManager.EMPTY);
        }

        @Override
        public void update() {
        }

        @Override
        public boolean isFinished() {
            return true;
        }
    }

    private void release(PowerUp.Type type, int x, int y) {
        powerUp = new PowerUp(this, type, x, y);
        play(SoundManager.ITEM_APPEAR);
    }

    private void popCoin(int x, int y) {
        coinAnimations.add(new CoinAnimation(x, y));
        addCoin();
    }

    public void takeCoin(int x, int y) {
        tiles.set(x >> 4, y >> 4, TileManager.EMPTY);
        addCoin();
    }

    private void addCoin() {
        play(SoundManager.COIN);
        coins++;
        if (coins == 100) {
            coins = 0;
            addLife();
        }
        addPoints(200);
    }

    private void addLife() {
        lives++;
        play(SoundManager.ONE_UP);
    }

    public void collect(PowerUp item) {
        int x = item.getX() - cameraX;
        if (item.type == PowerUp.Type.ONE_UP) {
            floatingScores.add(new FloatingScore(11, x, item.getY()));
            addLife();
            return;
        }
        floatingScores.add(new FloatingScore(6, x, item.getY()));
        addPoints(1000);
        play(SoundManager.POWER_UP);
        if (item.type == PowerUp.Type.STAR) {
            player.starTimer = 35;
        } else if (player.status == Player.SMALL) {
            player.status = Player.SUPER;
            player.state = Player.GROUND;
            setMode(Mode.GROWING);
        } else if (player.status == Player.SUPER) {
            player.status = Player.FIRE;
            player.state = Player.GROUND;
            setMode(Mode.FIRE_CHANGE);
        }
    }

    public void hurtPlayer() {
        if (player.isSmall()) {
            killPlayer();
            return;
        }
        player.status = Player.SMALL;
        player.injuryTimer = 8;
        player.state = Player.JUMPING;
        play(SoundManager.PIPE_POWER_DOWN);
        setMode(Mode.SHRINKING);
    }

    private void killPlayer() {
        player.startDying();
        setMode(Mode.DYING);
        loseMusic();
    }

    private void loseMusic() {
        hurryFrames = 0;
        sounds.stopAllSounds();
        music.stopMusic();
        play(SoundManager.DEATH);
    }

    /** Premio de la escala de enemigos encadenados. */
    public void addScore(int index, Enemy enemy) {
        int i = Math.min(index, FloatingScore.LABELS.length - 1);
        floatingScores.add(new FloatingScore(i, enemy.getX() - cameraX, enemy.getY()));
        if (i == FloatingScore.LABELS.length - 1) {
            addLife();
        } else {
            addPoints(Integer.parseInt(FloatingScore.LABELS[i]));
        }
    }

    public void countKill() {
        kills++;
    }

    public void addPoints(int points) {
        score = Math.min(999999, score + points);
    }

    public boolean throwFireball(int slot, int x, int y, boolean toRight) {
        if (fireballs[slot] != null) {
            return false;
        }
        fireballs[slot] = new Fireball(this, x, y, toRight);
        play(SoundManager.FIREBALL);
        return true;
    }

    public void enterPipe(int col) {
        if (mode == Mode.PLAYING && area == Area.MAIN && (col == stage.bonusPipeCol || stage.warpAt(col) != null)) {
            player.behind = true;
            play(SoundManager.PIPE_POWER_DOWN);
            setMode(Mode.PIPE_DOWN);
        }
    }

    public void enterSidePipe() {
        if (mode == Mode.PLAYING) {
            player.behind = true;
            play(SoundManager.PIPE_POWER_DOWN);
            setMode(Mode.PIPE_SIDE);
        }
    }

    private void leaveSidePipe() {
        if (area == Area.BONUS) {
            loadMain((stage.returnPipeCol - PIPE_MARGIN) * 16);
            climbOut(stage.returnPipeCol);
        } else {
            goOutside();
        }
    }

    /** Termina este mundo y pasa al indicado; si todavía no existe, sale afuera. */
    private void warpTo(String name) {
        int index = Stage.indexOf(name);
        if (index < 0) {
            goOutside();
            return;
        }
        nextStage = index;
        music.stopMusic();
        setMode(Mode.FINISHED);
    }

    private void goOutside() {
        loadExit();
        climbOut(stage.exitPipeCol);
    }

    private void climbOut(int pipeCol) {
        player.place(pipeCol * 16 + 8, 0xf0);
        player.behind = true;
        setMode(Mode.PIPE_UP);
    }

    public void touchPole(int playerY) {
        if (mode != Mode.PLAYING) {
            return;
        }
        player.facing = Player.RIGHT;
        scrollLocked = true;
        flagPole.touch(playerY);
        hurryFrames = 0;
        sounds.stopAllSounds();
        music.stopMusic();
        play(SoundManager.FLAGPOLE);
        setMode(Mode.FLAG_SLIDE);
    }

    /** Avanza la vista y, por separado, la cámara que tendría la pantalla original. */
    public void scroll(int pixels, int previousX) {
        int lastColumn = (tiles.getColumns() - 1) * TileManager.SIZE;
        cameraX = Math.min(lastColumn - WIDTH, cameraX + scrollAmount(pixels, previousX - cameraX - EXTRA));
        originalCamera = Math.min(lastColumn - ORIGINAL_WIDTH,
            originalCamera + scrollAmount(pixels, previousX - originalCamera));
        if (area != Area.MAIN) {
            return;
        }
        checkpointReached |= originalCamera >= stage.checkpointCol * 16;
        if (hidden1Up && originalCamera + ORIGINAL_WIDTH > stage.hiddenBlockCol * 16) {
            hidden1Up = false;
        }
    }

    private static int scrollAmount(int pixels, int screenX) {
        if (screenX < 0x50) {
            return 0;
        }
        return pixels >= 2 && screenX < 0x70 ? pixels - 1 : pixels;
    }

    /** Suma con tope de velocidad; velocidades y gravedad en 1/256 de pixel. */
    public static int applyGravity(int speed, int gravity, int max) {
        int result = speed + gravity;
        return result >> 8 >= max && (result & 0xff) >= 0x80 ? max << 8 : result;
    }

    /** El sonido del conteo es continuo: en pausa se corta y al seguir vuelve a empezar. */
    public void silenceTick() {
        if (tickFrames > 0) {
            tickFrames = 0;
            sounds.stopSound(SoundManager.TICK);
        }
    }

    public void play(String sound) {
        sounds.playSound(sound);
    }

    // ----------------------------------------------------------------- dibujo

    public void draw(Graphics2D g2) {
        tiles.drawBackground(g2, cameraX, WIDTH, HEIGHT);
        if (castle != null) {
            castle.drawFlag(g2, cameraX);
        }
        if (powerUp != null && powerUp.isRising()) {
            powerUp.draw(g2, cameraX);
        }
        if (player.behind) {
            player.draw(g2, cameraX);
        }
        if (castle != null) {
            castle.draw(g2, cameraX);
        }
        tiles.draw(g2, cameraX, WIDTH, frame);
        if (flagPole != null) {
            flagPole.draw(g2, cameraX);
        }
        for (BlockBump bump : blockBumps) {
            tiles.drawTile(g2, bump.tile, bump.col * 16 - cameraX, bump.getY(), frame);
        }
        if (powerUp != null && !powerUp.isRising()) {
            powerUp.draw(g2, cameraX);
        }
        for (Platform platform : platforms) {
            platform.draw(g2, cameraX);
        }
        for (Enemy enemy : enemies) {
            enemy.draw(g2, cameraX);
        }
        for (Fireball fireball : fireballs) {
            if (fireball != null) {
                fireball.draw(g2, cameraX);
            }
        }
        for (BrickParticle particle : brickParticles) {
            particle.draw(g2, cameraX, frame);
        }
        for (CoinAnimation coin : coinAnimations) {
            coin.draw(g2, cameraX, frame);
        }
        if (castle != null) {
            castle.drawFireworks(g2, cameraX);
        }
        if (!player.behind) {
            player.draw(g2, cameraX);
        }
        for (FloatingScore floating : floatingScores) {
            floating.draw(g2);
        }
    }

    // --------------------------------------------------------------- consultas

    /** Durante un cambio de tamaño o la muerte se detienen enemigos, objetos y tiempo. */
    public boolean isFrozen() {
        return mode == Mode.GROWING || mode == Mode.SHRINKING || mode == Mode.FIRE_CHANGE || mode == Mode.DYING;
    }

    /** Paso de la animación de crecer o achicarse; negativo antes de empezar. */
    public int getSizeChangeStep() {
        int start = mode == Mode.GROWING ? 7 : 15;
        return modeFrames < start ? -1 : (modeFrames - start) / 4;
    }

    public TileManager getTiles() {
        return tiles;
    }

    public Player getPlayer() {
        return player;
    }

    public List<Enemy> getEnemies() {
        return enemies;
    }

    public PowerUp getPowerUp() {
        return powerUp;
    }

    public Mode getMode() {
        return mode;
    }

    public int getCameraX() {
        return cameraX;
    }

    public boolean isScrollLocked() {
        return scrollLocked;
    }

    public int getFrame() {
        return frame;
    }

    public int getScore() {
        return score;
    }

    public int getCoins() {
        return coins;
    }

    public int getLives() {
        return lives;
    }

    public int getTime() {
        return time;
    }

    public int getKills() {
        return kills;
    }
}
