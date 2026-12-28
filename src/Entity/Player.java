package Entity;

import Main.Input;
import Main.Level;
import Main.SoundManager;
import Main.Sprites;
import tile.TileManager;

import java.awt.Graphics2D;
import java.awt.Rectangle;
import java.awt.image.BufferedImage;

/**
 * Mario. Usa las mismas cuentas enteras del original: la posición horizontal se
 * guarda en 1/16 de pixel y la vertical en 1/256. El origen es siempre el de la
 * figura de 32 px de alto; Mario pequeño ocupa la mitad de abajo.
 */
public class Player {

    public static final int GROUND = 0;
    public static final int JUMPING = 1;
    public static final int FALLING = 2;
    public static final int CLIMBING = 3;

    public static final int SMALL = 0;
    public static final int SUPER = 1;
    public static final int FIRE = 2;

    public static final int RIGHT = 1;
    public static final int LEFT = 2;

    // Según la velocidad al saltar: <9, <16, <25, <28 y más
    private static final int[] JUMP_SPEED_LIMITS = {0x09, 0x10, 0x19, 0x1c};
    private static final int[] JUMP_GRAVITY = {0x20, 0x20, 0x1e, 0x28, 0x28};
    private static final int[] FALL_GRAVITY = {0x70, 0x70, 0x60, 0x90, 0x90};
    private static final int[] JUMP_SPEED = {-4, -4, -4, -5, -5};
    private static final int[] FRICTION = {0xe4, 0x98, 0xd0};
    private static final int MAX_RUN = 0x28;
    private static final int MAX_WALK = 0x18;
    private static final int[] ANIMATION_DELAY = {2, 4, 7};
    private static final int[] GROW_FRAMES = {0, 1, 0, 1, 0, 1, 2, 0, 1, 2};
    private static final int[] SHRINK_FRAMES = {2, 0, 2, 0, 2, 0, 2, 0, 2, 0};

    // Columnas de la hoja mario.png (fila de arriba grande, fila de abajo pequeño)
    private static final int IDLE = 0, WALK = 1, SKID = 4, JUMP = 5, CROUCH = 6, DEAD = 6,
        CLIMB = 7, SWIM = 9, THROW = 10, MIDDLE = 10;

    private final Level level;

    private int posX;
    private int posY;
    private int speedX;
    private int speedY;
    public int state = GROUND;
    public int status = SMALL;
    public int facing = RIGHT;
    private int movingDir = 0;
    private int collisionBits = 3;
    private boolean crouching;
    private boolean runningSpeed;
    private int absSpeed;
    private int gravity;
    private int fallGravity = 0x28;
    private int jumpOriginY;
    private int maxLeft;
    private int maxRight;
    private int friction;
    private boolean previousJump;
    private boolean previousRun;

    private int runTimer;
    private int sideTimer;
    private int bounceTimer;
    private int climbTimer;
    public int stompTimer;
    public int injuryTimer;
    public int starTimer;
    public int stompChain;

    private int animationFrame;
    private int animationTimer;
    private int animationDelay = 7;
    private int column = IDLE;
    private int pressedDirection;
    private int throwTimer;
    private int fireballCount;

    /** Se dibuja detrás de los bloques (dentro de un caño o del castillo). */
    public boolean behind;
    private int scroll;
    private int previousX;

    public Player(Level level) {
        this.level = level;
    }

    public int getX() {
        return posX >> 4;
    }

    public int getY() {
        return posY >> 8;
    }

    public int getSpeedX() {
        return speedX >> 8;
    }

    public int getSpeedY() {
        return speedY >> 8;
    }

    public boolean isSmall() {
        return status == SMALL;
    }

    public boolean isStarred() {
        return starTimer > 0;
    }

    public boolean isRightBlocked() {
        return (collisionBits & RIGHT) == 0;
    }

    /** Coloca a Mario quieto en un punto; conserva su tamaño. */
    public void place(int x, int y) {
        posX = x << 4;
        posY = y << 8;
        speedX = 0;
        speedY = 0;
        absSpeed = 0;
        state = GROUND;
        facing = RIGHT;
        movingDir = 0;
        collisionBits = 3;
        crouching = false;
        runningSpeed = false;
        fallGravity = 0x28;
        gravity = 0x28;
        behind = false;
        previousX = 0;
        animationFrame = 0;
    }

    public void moveY(int pixels) {
        posY += pixels << 8;
    }

    private void setX(int x) {
        posX = (x << 4) | (posX & 15);
    }

    private void setSpeedX(int speed) {
        speedX = (speed << 8) | (speedX & 0xff);
    }

    public void setSpeedY(int speed) {
        speedY = (speed << 8) | (speedY & 0xff);
    }

    public void bounce() {
        setSpeedY(-4);
    }

    public Rectangle getBounds() {
        if (isSmall()) {
            return new Rectangle(getX() + 3, getY() + 20, 11, 13);
        }
        int top = crouching ? 20 : 8;
        return new Rectangle(getX() + 2, getY() + top, 13, 33 - top);
    }

    public void tickTimers(boolean interval) {
        runTimer = Math.max(0, runTimer - 1);
        sideTimer = Math.max(0, sideTimer - 1);
        bounceTimer = Math.max(0, bounceTimer - 1);
        climbTimer = Math.max(0, climbTimer - 1);
        stompTimer = Math.max(0, stompTimer - 1);
        animationTimer = Math.max(0, animationTimer - 1);
        throwTimer = Math.max(0, throwTimer - 1);
        if (interval) {
            injuryTimer = Math.max(0, injuryTimer - 1);
            starTimer = Math.max(0, starTimer - 1);
        }
    }

    // ------------------------------------------------------------ movimiento

    public void update(Input keys) {
        int direction = keys.direction();
        boolean down = keys.down;
        boolean up = keys.up;
        if (down && state == GROUND && direction != 0) {
            direction = 0;
            down = false;
        }

        if (isSmall()) {
            crouching = false;
        } else if (state == GROUND) {
            crouching = down;
        }

        pressedDirection = direction;
        applyPhysics(keys, direction, up, down);
        if (state != CLIMBING) {
            climbTimer = 0x18;
        }
        scroll = 0;
        switch (state) {
            case GROUND:
                updateAnimationSpeed(keys);
                if (direction != 0) {
                    facing = direction;
                }
                applyFriction(direction);
                moveHorizontally();
                break;
            case JUMPING:
                if (getSpeedY() >= 0 || !(keys.jump && previousJump) && jumpOriginY - getY() >= 1) {
                    gravity = fallGravity;
                }
                moveInAir(direction);
                break;
            case FALLING:
                gravity = fallGravity;
                moveInAir(direction);
                break;
            default:
                climb(direction);
                break;
        }

        if (getSpeedX() != 0) {
            movingDir = getSpeedX() > 0 ? RIGHT : LEFT;
        }
        updateScroll(direction);
        checkBlocks(down);
        previousX = getX();
        previousJump = keys.jump;
    }

    /** Salto de la muerte: sin colisiones ni control. */
    public void updateDying() {
        gravity = 0x28;
        moveVertically();
    }

    private void applyPhysics(Input keys, int direction, boolean up, boolean down) {
        if (state == CLIMBING) {
            speedY = up ? -0x100 + 0x20 : down ? 0x1ff : 0;
            animationDelay = up ? 8 : 4;
            return;
        }

        if (keys.jump && !previousJump && state == GROUND) {
            int i = 0;
            while (i < JUMP_SPEED_LIMITS.length && absSpeed >= JUMP_SPEED_LIMITS[i]) {
                i++;
            }
            posY &= ~0xff;
            jumpOriginY = getY();
            state = JUMPING;
            gravity = JUMP_GRAVITY[i];
            fallGravity = FALL_GRAVITY[i];
            speedY = JUMP_SPEED[i] << 8;
            level.play(isSmall() ? SoundManager.JUMP_SMALL : SoundManager.JUMP);
        }

        boolean run;
        if (state != GROUND) {
            run = absSpeed >= 0x19;
        } else if (direction != movingDir) {
            run = false;
        } else if (keys.run) {
            runTimer = 10;
            run = true;
        } else {
            run = runTimer > 0;
        }
        maxRight = run ? MAX_RUN : MAX_WALK;
        maxLeft = -maxRight;
        friction = FRICTION[run ? 0 : runningSpeed || absSpeed >= 0x21 ? 2 : 1];
        if (facing != movingDir) {
            friction *= 2;
        }
    }

    private void updateAnimationSpeed(Input keys) {
        if (absSpeed >= 0x1c) {
            runningSpeed = true;
            animationDelay = ANIMATION_DELAY[0];
            return;
        }
        if (keys.anyButJump()) {
            if (keys.direction() == movingDir) {
                runningSpeed = false;
            } else if (absSpeed < 0x0b) {
                movingDir = facing;
                speedX = 0;
            }
        }
        animationDelay = ANIMATION_DELAY[absSpeed >= 0x0e ? 1 : 2];
    }

    private void applyFriction(int direction) {
        int allowed = direction & collisionBits;
        if (allowed == 0 && getSpeedX() == 0) {
            absSpeed = 0;
            return;
        }
        boolean toRight = allowed == 0 ? getSpeedX() < 0 : allowed == RIGHT;
        if (toRight) {
            speedX += friction;
            if (getSpeedX() >= maxRight) {
                setSpeedX(maxRight);
            }
        } else {
            speedX -= friction;
            if (getSpeedX() < maxLeft) {
                setSpeedX(maxLeft);
            }
        }
        absSpeed = Math.abs(getSpeedX());
    }

    private void moveHorizontally() {
        int before = getX();
        posX += getSpeedX();
        scroll = getX() - before;
    }

    private void moveInAir(int direction) {
        if (direction != 0) {
            applyFriction(direction);
        }
        moveHorizontally();
        moveVertically();
    }

    private void moveVertically() {
        posY += speedY;
        speedY = Level.applyGravity(speedY, gravity, 4);
    }

    private void climb(int direction) {
        posY += speedY;
        if ((direction & collisionBits) == 0) {
            climbTimer = 0;
        } else if (climbTimer == 0) {
            // Pasa al otro lado del mástil
            climbTimer = 0x18;
            boolean toRight = direction == RIGHT;
            int step = toRight ? (facing == RIGHT ? 14 : 4) : (facing == RIGHT ? -4 : -14);
            setX(getX() + step);
            facing = direction == RIGHT ? LEFT : RIGHT;
        }
    }

    private void updateScroll(int direction) {
        if (!level.isScrollLocked() && sideTimer == 0 && scroll > 0) {
            level.scroll(scroll, previousX);
        }
        int cameraX = level.getCameraX();
        // Quieto contra el borde también pierde el impulso que llevaba
        if (getX() <= cameraX) {
            setX(cameraX);
            if (direction != RIGHT) {
                setSpeedX(0);
            }
        } else if (getX() >= cameraX + Level.WIDTH - 16) {
            setX(cameraX + Level.WIDTH - 17);
            if (direction != LEFT) {
                setSpeedX(0);
            }
        }
    }

    // ------------------------------------------------- colisiones con bloques

    private void checkBlocks(boolean down) {
        if (state == GROUND || state == CLIMBING) {
            state = FALLING;
        }
        int y = getY();
        if (y < 0 || y >= 256) {
            return;
        }
        collisionBits = 3;
        if (y >= 0xcf) {
            return;
        }
        TileManager tiles = level.getTiles();
        boolean low = isSmall() || crouching;

        if (y >= (low ? 0x10 : 0x20)) {
            int headX = getX() + 8;
            int headY = y + (low ? 0x12 : 4);
            char head = tiles.atPixel(headX, headY);
            if (head == TileManager.COIN) {
                level.takeCoin(headX, headY);
                return;
            }
            if (head != TileManager.EMPTY && !TileManager.isPole(head) && getSpeedY() < 0 && (y & 15) >= 4) {
                if (!TileManager.isBumpable(head)) {
                    level.play(SoundManager.BUMP);
                    setSpeedY(1);
                } else if (bounceTimer > 0) {
                    setSpeedY(1);
                } else {
                    bounceTimer = 0x10;
                    setSpeedY(level.hitBlock(headX >> 4, headY >> 4) ? -2 : 0);
                }
            }
        }

        y = getY();
        int feetY = y + 32;
        char leftFoot = tiles.atPixel(getX() + 3, feetY);
        char rightFoot = tiles.atPixel(getX() + 12, feetY);
        if (leftFoot == TileManager.COIN) {
            level.takeCoin(getX() + 3, feetY);
            return;
        }
        if (leftFoot == TileManager.EMPTY && rightFoot == TileManager.COIN) {
            level.takeCoin(getX() + 12, feetY);
            return;
        }
        char foot = leftFoot != TileManager.EMPTY ? leftFoot : rightFoot;
        if (TileManager.isSolid(foot) && getSpeedY() >= 0) {
            if ((y & 15) >= 5) {
                blockMovement(movingDir);
                return;
            }
            posY = ((y & ~15) << 8) | (posY & 0xff);
            speedY = 0;
            stompChain = 0;
            state = GROUND;
            if (down && leftFoot == TileManager.PIPE_TOP_LEFT && rightFoot == TileManager.PIPE_TOP_RIGHT) {
                level.enterPipe(getX() >> 4);
            }
        }

        checkSides(tiles, low);
    }

    /** Se apoya en una plataforma móvil si le cayó encima o ya viajaba en ella. */
    public void landOn(Platform platform) {
        if (speedY < 0 || !platform.holds(getX() + 3, getX() + 12, getY() + 32)) {
            return;
        }
        posY = (platform.getY() - 32) << 8;
        speedY = 0;
        stompChain = 0;
        state = GROUND;
    }

    private void checkSides(TileManager tiles, boolean low) {
        for (int side = LEFT; side >= RIGHT; side--) {
            int y = getY();
            int x = getX() + (side == LEFT ? 2 : 13);
            if (y >= 0x20) {
                char upper = tiles.atPixel(x, y + (low ? 24 : 8));
                if (upper != TileManager.EMPTY && upper != TileManager.SIDE_PIPE_TOP && !TileManager.isPole(upper)) {
                    touchSide(upper, side, x, y + (low ? 24 : 8));
                    return;
                }
            }
            if (y < 8 || y >= 0xd0) {
                return;
            }
            char lower = tiles.atPixel(x, y + 24);
            if (lower != TileManager.EMPTY) {
                touchSide(lower, side, x, y + 24);
                return;
            }
        }
    }

    private void touchSide(char tile, int side, int x, int y) {
        if (tile == TileManager.HIDDEN_1UP) {
            return;
        }
        if (TileManager.isPole(tile)) {
            int offset = getX() & 15;
            if (offset >= 6 && offset < 10) {
                level.touchPole(getY());
                holdPole(x >> 4);
            }
        } else if (tile == TileManager.COIN) {
            level.takeCoin(x, y);
        } else if (tile == TileManager.SIDE_PIPE_BOTTOM && state == GROUND && facing == RIGHT) {
            level.enterSidePipe();
        } else {
            blockMovement(side);
        }
    }

    private void holdPole(int col) {
        state = CLIMBING;
        speedX = 0;
        setX(col * 16 + (facing == RIGHT ? -7 : 7));
    }

    /** Frena contra una pared y empuja un pixel hacia afuera. */
    private void blockMovement(int side) {
        boolean pushing = side == RIGHT ? getSpeedX() >= 0 : getSpeedX() < 1;
        if (pushing) {
            sideTimer = 0x10;
            setSpeedX(0);
            setX(getX() + (side == RIGHT ? -1 : 1));
        }
        collisionBits &= ~(side == RIGHT ? RIGHT : LEFT);
    }

    /** Dentro del caño lateral avanza a velocidad fija hasta quedar alineado. */
    public void updateSidePipe() {
        boolean aligned = (getX() & 15) == 0;
        setSpeedX(aligned ? 0 : 8);
        update(aligned ? Input.NONE : Input.WALK_RIGHT);
    }

    // ------------------------------------------------------- bolas de fuego

    public void updateFire(Input input) {
        boolean pressed = input.run && !previousRun;
        previousRun = input.run;
        if (status != FIRE || !pressed || crouching || state == CLIMBING || getY() < 0 || getY() >= 256) {
            return;
        }
        if (level.throwFireball(fireballCount & 1, getX() + 4, getY(), facing == RIGHT)) {
            fireballCount++;
            throwTimer = animationDelay;
            animationTimer = Math.max(0, animationDelay - 1);
        }
    }

    // --------------------------------------------------------------- estados

    public void startDying() {
        speedX = 0;
        speedY = -4 << 8;
        state = JUMPING;
        crouching = false;
    }

    // --------------------------------------------------------------- dibujo

    public void draw(Graphics2D g2, int cameraX) {
        Level.Mode mode = level.getMode();
        int frame = level.getFrame();
        if (injuryTimer > 0 && (frame & 1) == 1) {
            return;
        }

        boolean big = !isSmall();
        int column = this.column;
        if (mode == Level.Mode.DYING) {
            column = DEAD;
            big = false;
        } else if (mode == Level.Mode.GROWING || mode == Level.Mode.SHRINKING) {
            int step = level.getSizeChangeStep();
            boolean growing = mode == Level.Mode.GROWING;
            if (step < 0) {
                column = IDLE;
                big = !growing;
            } else if (growing) {
                int size = GROW_FRAMES[Math.min(step, 9)];
                column = size == 1 ? MIDDLE : IDLE;
                big = size == 2;
            } else {
                column = SWIM;
                big = SHRINK_FRAMES[Math.min(step, 9)] == 0;
            }
        }

        BufferedImage sheet = Sprites.get("mario", Sprites.PALETTE_MARIO, currentPalette(mode, frame));
        BufferedImage image = sheet.getSubimage(column * 16, big ? 0 : 32, 16, 32);
        Sprites.draw(g2, image, getX() - cameraX, getY() + 1, facing == LEFT, false);
    }

    private int[] currentPalette(Level.Mode mode, int frame) {
        int[] base = status == FIRE ? Sprites.PALETTE_FIRE : Sprites.PALETTE_MARIO;
        if (mode == Level.Mode.FIRE_CHANGE) {
            return Sprites.cyclingPalette(frame >> 2, base);
        }
        if (isStarred()) {
            return Sprites.cyclingPalette(starTimer >= 8 ? frame >> 1 : frame >> 3, base);
        }
        return base;
    }

    /** Avanza la animación una vez por cuadro, sin depender de cuántas veces se dibuje. */
    public void updateFrame() {
        column = chooseFrame();
    }

    private int chooseFrame() {
        if (throwTimer > 0 && !isSmall()) {
            return THROW;
        }
        if (state == CLIMBING) {
            return speedY == 0 ? CLIMB : CLIMB + advanceAnimation(2);
        }
        if (state == FALLING) {
            return WALK + animationFrame % 3;
        }
        if (crouching) {
            animationFrame = 0;
            return CROUCH;
        }
        if (state == JUMPING) {
            animationFrame = 0;
            return JUMP;
        }
        if (getSpeedX() == 0 && pressedDirection == 0) {
            animationFrame = 0;
            return IDLE;
        }
        if (absSpeed >= 9 && movingDir != facing) {
            animationFrame = 0;
            return SKID;
        }
        return WALK + advanceAnimation(3);
    }

    private int advanceAnimation(int count) {
        int current = animationFrame % count;
        if (animationTimer == 0 && !level.isFrozen()) {
            animationTimer = animationDelay;
            animationFrame = (current + 1) % count;
        }
        return current;
    }
}
