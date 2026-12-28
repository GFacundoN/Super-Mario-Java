package Entity;

import Main.Level;
import Main.SoundManager;
import Main.Sprites;
import tile.TileManager;

import java.awt.Graphics2D;
import java.awt.Rectangle;
import java.awt.image.BufferedImage;
import java.util.HashSet;
import java.util.Set;

/**
 * Goomba o Koopa Troopa, que puede tener alas. El origen es el de una figura de
 * 24 px de alto; el Goomba ocupa los 16 de abajo.
 */
public class Enemy {

    public enum Type { GOOMBA, KOOPA }

    /** Estados propios del enemigo, como en el original. */
    private enum State { WALKING, FALLING, STUNNED, UPSIDE_DOWN, STOMPED, SLIDING, SLIDING_FALLING, DEFEATED }

    private static final int WALK_SPEED = 8;
    private static final int SHELL_SPEED = 0x30;
    private static final int GRAVITY = 0x3d;
    private static final int HOVER_SPEED = 0x80;
    private static final int HOVER_RANGE = 64;

    private final Level level;
    public final Type type;
    private final boolean staysOnPlatform;
    private boolean flying;

    private int posX;
    private int posY;
    private final int hoverTop;
    private int speedX = -WALK_SPEED;
    private int speedY;
    private boolean movingRight;
    private State state = State.WALKING;
    private int timer;
    private int shellChain;
    private boolean touchingPlayer;
    private boolean removed;
    private final Set<Enemy> touching = new HashSet<>();

    public Enemy(Level level, Type type, int x, int y, boolean staysOnPlatform, boolean flying) {
        this.level = level;
        this.type = type;
        this.staysOnPlatform = staysOnPlatform;
        this.flying = flying;
        this.posX = x << 4;
        this.posY = y << 8;
        this.hoverTop = y;
        if (flying) {
            speedX = 0;
            speedY = HOVER_SPEED;
        }
    }

    public int getX() {
        return posX >> 4;
    }

    public int getY() {
        return posY >> 8;
    }

    public boolean isRemoved() {
        return removed;
    }

    public boolean isDefeated() {
        return state == State.DEFEATED;
    }

    public boolean isStomped() {
        return state == State.STOMPED || state == State.UPSIDE_DOWN;
    }

    /** Goomba ya pisado, aunque todavía esté cayendo. */
    public boolean isFlat() {
        return type == Type.GOOMBA && (isStomped() || state == State.STUNNED);
    }

    /** Caparazón en movimiento. */
    public boolean isSliding() {
        return state == State.SLIDING || state == State.SLIDING_FALLING;
    }

    public boolean isMovingRight() {
        return movingRight;
    }

    public void remove() {
        removed = true;
    }

    public Rectangle getBounds() {
        return type == Type.GOOMBA
            ? new Rectangle(getX() + 3, getY() + 14, 11, 7)
            : new Rectangle(getX() + 2, getY() + 9, 13, 13);
    }

    public void tickInterval() {
        timer = Math.max(0, timer - 1);
    }

    public void update() {
        if (state != State.DEFEATED && !flying) {
            checkBlocks();
        }
        if ((level.getFrame() & 1) == 1) {
            checkOtherEnemies();
        } else {
            checkPlayer();
        }
        if (!level.isFrozen() && !removed) {
            move();
        }
        int cameraX = level.getCameraX();
        if (getX() < cameraX - 72 || getX() > cameraX + Level.WIDTH + 72 || getY() >= 256) {
            removed = true;
        }
    }

    // ------------------------------------------------------------ movimiento

    private void move() {
        if (flying) {
            hover();
            return;
        }
        switch (state) {
            case WALKING:
            case SLIDING:
                posX += speedX;
                break;
            case FALLING:
            case STUNNED:
            case DEFEATED:
                fall();
                posX += speedX;
                break;
            case SLIDING_FALLING:
                fall();
                posX += speedX > 0 ? speedX - 0x18 : speedX + 0x18;
                break;
            default:
                waitOnGround();
                break;
        }
    }

    private void hover() {
        posY += speedY;
        if (getY() <= hoverTop) {
            speedY = HOVER_SPEED;
        } else if (getY() >= hoverTop + HOVER_RANGE) {
            speedY = -HOVER_SPEED;
        }
        movingRight = level.getPlayer().getX() > getX();
    }

    private void fall() {
        posY += speedY;
        speedY = Level.applyGravity(speedY, GRAVITY, 3);
    }

    /** Goomba aplastado que desaparece o caparazón que vuelve a caminar. */
    private void waitOnGround() {
        if (timer == 0) {
            state = State.WALKING;
            movingRight = (level.getFrame() & 1) == 0;
            speedX = movingRight ? WALK_SPEED : -WALK_SPEED;
        } else if (timer <= 0x0e && type == Type.GOOMBA) {
            removed = true;
        }
    }

    private void checkBlocks() {
        int y = getY();
        if (y < 6 || y >= 194) {
            return;
        }
        TileManager tiles = level.getTiles();
        int footX = getX() + 8;
        int footY = y + 24;
        char below = tiles.atPixel(footX, footY);
        if (below == TileManager.BUMPING) {
            tiles.set(footX >> 4, footY >> 4, TileManager.EMPTY);
            bumpFromBelow();
            return;
        }
        int offset = (y & 15) - 8;
        if (TileManager.isSolid(below) && offset >= 0 && offset < 5) {
            land();
        } else {
            startFalling();
        }
        if (state != State.STOMPED && state != State.UPSIDE_DOWN) {
            checkSides(tiles);
        }
    }

    private void startFalling() {
        if (state == State.WALKING) {
            state = State.FALLING;
        } else if (state == State.SLIDING) {
            state = State.SLIDING_FALLING;
        } else if (isStomped()) {
            // Pisado en el aire: termina de caer antes de quedarse quieto
            state = State.STUNNED;
        }
    }

    private void land() {
        switch (state) {
            case FALLING:
                snapToGround();
                state = State.WALKING;
                if (type == Type.KOOPA && movingRight == getX() - level.getPlayer().getX() >= 0) {
                    turnAround();
                }
                break;
            case SLIDING_FALLING:
                snapToGround();
                state = State.SLIDING;
                break;
            case STUNNED:
                snapToGround();
                state = State.UPSIDE_DOWN;
                timer = 0x10;
                break;
            default:
                break;
        }
    }

    private void snapToGround() {
        posY = ((getY() & ~15) | 8) << 8;
        speedY = 0;
    }

    private void checkSides(TileManager tiles) {
        if (getY() < 0x20) {
            return;
        }
        char side = tiles.atPixel(getX() + (movingRight ? 16 : 0), getY() + 20);
        if (TileManager.isSolid(side)) {
            if (isSliding()) {
                level.play(SoundManager.BUMP);
            }
            turnAround();
        } else if (staysOnPlatform && state == State.WALKING
                && !TileManager.isSolid(tiles.atPixel(getX() + (movingRight ? 14 : 2), getY() + 24))) {
            turnAround();
        }
    }

    public void turnAround() {
        speedX = -speedX;
        movingRight = !movingRight;
    }

    // -------------------------------------------------------------- golpes

    /** Golpe desde el bloque de abajo: el Goomba muere y el Koopa queda dado vuelta. */
    private void bumpFromBelow() {
        if (type == Type.GOOMBA) {
            defeat();
        } else {
            launch();
            state = State.STUNNED;
        }
        level.addScore(1, this);
    }

    /** Muerte por caparazón, bola de fuego, estrella o bloque. */
    private void defeat() {
        launch();
        state = State.DEFEATED;
        level.countKill();
        level.play(SoundManager.KICK_KILL);
    }

    public void defeatWithPoints() {
        defeat();
        level.addScore(type == Type.GOOMBA ? 1 : 2, this);
    }

    private void launch() {
        flying = false;
        posY -= 2 << 8;
        speedY = -3 << 8;
        movingRight = getX() >= level.getPlayer().getX();
        speedX = movingRight ? 0x10 : -0x10;
    }

    private void stomp() {
        Player player = level.getPlayer();
        level.play(SoundManager.STOMP);
        player.stompChain++;
        level.addScore(player.stompChain + player.stompTimer, this);
        player.stompTimer++;
        player.bounce();
        if (flying) {
            loseWings();
            return;
        }
        state = State.STOMPED;
        shellChain = 0;
        timer = 0x10;
        if (type == Type.GOOMBA) {
            level.countKill();
        }
    }

    private void loseWings() {
        flying = false;
        state = State.FALLING;
        speedX = movingRight ? WALK_SPEED : -WALK_SPEED;
        speedY = 0;
    }

    private void kick() {
        Player player = level.getPlayer();
        level.play(SoundManager.KICK_KILL);
        int points = 3 + player.stompChain;
        if (timer < 3) {
            // Más puntos cuanto más cerca está de despertarse
            points = new int[] {10, 6, 4}[timer];
        }
        state = State.SLIDING;
        movingRight = getX() >= player.getX();
        speedX = movingRight ? SHELL_SPEED : -SHELL_SPEED;
        level.addScore(points, this);
    }

    private void checkPlayer() {
        Player player = level.getPlayer();
        if (level.getMode() != Level.Mode.PLAYING || state == State.DEFEATED || !isFullyVisible()
                || player.getY() < 0 || player.getY() >= 0xe0) {
            return;
        }
        if (!getBounds().intersects(player.getBounds())) {
            touchingPlayer = false;
            return;
        }
        if (player.isStarred()) {
            defeatWithPoints();
            return;
        }
        if (touchingPlayer) {
            return;
        }
        touchingPlayer = true;

        if (state == State.STUNNED || isStomped()) {
            if (type == Type.KOOPA) {
                kick();
            }
            return;
        }
        if (player.getSpeedY() > 0 || player.stompTimer > 0) {
            stomp();
        } else if (player.injuryTimer == 0) {
            boolean playerOnRight = player.getX() >= getX();
            if (playerOnRight != movingRight) {
                turnAround();
            }
            level.hurtPlayer();
        }
    }

    private boolean isFullyVisible() {
        int screenX = getX() - level.getCameraX();
        return screenX >= 0 && screenX <= Level.WIDTH - 16;
    }

    private void checkOtherEnemies() {
        if (!isFullyVisible() || state == State.DEFEATED) {
            return;
        }
        for (Enemy other : level.getEnemies()) {
            if (other == this) {
                break;
            }
            if (other.removed || other.state == State.DEFEATED || !other.isFullyVisible()) {
                continue;
            }
            if (!getBounds().intersects(other.getBounds())) {
                touching.remove(other);
            } else if (isSliding() || other.isSliding()) {
                hitByShell(other);
            } else if (touching.add(other)) {
                turnAround();
                other.turnAround();
            }
        }
    }

    private void hitByShell(Enemy other) {
        if (isSliding() && other.isSliding()) {
            other.defeatWithPoints();
            defeatWithPoints();
            return;
        }
        Enemy shell = isSliding() ? this : other;
        Enemy victim = isSliding() ? other : this;
        victim.defeat();
        level.addScore(shell.shellChain + 4, victim);
        shell.shellChain++;
    }

    // --------------------------------------------------------------- dibujo

    public void draw(Graphics2D g2, int cameraX) {
        int x = getX() - cameraX;
        int y = getY() + 1;
        int frame = level.getFrame();
        boolean step = !level.isFrozen() && (frame & 8) != 0;
        if (type == Type.GOOMBA) {
            if (isFlat()) {
                Sprites.draw(g2, Sprites.get("goomba_aplastado"), x, y + 16, false, false);
            } else {
                Sprites.draw(g2, Sprites.get(step ? "goomba2" : "goomba1"), x, y + 8, false, isDefeated());
            }
            return;
        }
        if (state == State.WALKING || state == State.FALLING) {
            Sprites.draw(g2, sprite(step ? "koopa2" : "koopa1"), x, y, movingRight, false);
            if (flying) {
                Sprites.draw(g2, Sprites.get(step ? "ala2" : "ala1"), movingRight ? x - 2 : x + 8, y + 3, movingRight, false);
            }
            return;
        }
        boolean wakingUp = isStomped() && timer < 5 && (frame & 8) != 0;
        BufferedImage shell = sprite(wakingUp ? "caparazon_patas" : "caparazon");
        boolean upsideDown = isDefeated() || state == State.STUNNED || state == State.UPSIDE_DOWN;
        Sprites.draw(g2, shell, x, y + 8, false, upsideDown);
    }

    private BufferedImage sprite(String name) {
        return staysOnPlatform ? Sprites.get(name, Sprites.PALETTE_GREEN, Sprites.PALETTE_RED) : Sprites.get(name);
    }
}
