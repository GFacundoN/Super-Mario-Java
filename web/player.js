import { Level } from './level.js';
import { TileManager } from './tileManager.js';
import { Input } from './input.js';
import { Sprites } from './sprites.js';
import { SoundManager } from './soundManager.js';
import { Rectangle } from './rectangle.js';

/**
 * Mario. Usa las mismas cuentas enteras del original: la posición horizontal se
 * guarda en 1/16 de pixel y la vertical en 1/256. El origen es siempre el de la
 * figura de 32 px de alto; Mario pequeño ocupa la mitad de abajo.
 */
export class Player {
    static GROUND = 0;
    static JUMPING = 1;
    static FALLING = 2;
    static CLIMBING = 3;

    static SMALL = 0;
    static SUPER = 1;
    static FIRE = 2;

    static RIGHT = 1;
    static LEFT = 2;

    // Según la velocidad al saltar: <9, <16, <25, <28 y más
    static JUMP_SPEED_LIMITS = [0x09, 0x10, 0x19, 0x1c];
    static JUMP_GRAVITY = [0x20, 0x20, 0x1e, 0x28, 0x28];
    static FALL_GRAVITY = [0x70, 0x70, 0x60, 0x90, 0x90];
    static JUMP_SPEED = [-4, -4, -4, -5, -5];
    static FRICTION = [0xe4, 0x98, 0xd0];
    static MAX_RUN = 0x28;
    static MAX_WALK = 0x18;
    static ANIMATION_DELAY = [2, 4, 7];
    static GROW_FRAMES = [0, 1, 0, 1, 0, 1, 2, 0, 1, 2];
    static SHRINK_FRAMES = [2, 0, 2, 0, 2, 0, 2, 0, 2, 0];

    // Columnas de la hoja mario.png (fila de arriba grande, fila de abajo pequeño)
    static IDLE = 0;
    static WALK = 1;
    static SKID = 4;
    static JUMP = 5;
    static CROUCH = 6;
    static DEAD = 6;
    static CLIMB = 7;
    static SWIM = 9;
    static THROW = 10;
    static MIDDLE = 10;

    level = null;

    posX = 0;
    posY = 0;
    speedX = 0;
    speedY = 0;
    state = Player.GROUND;
    status = Player.SMALL;
    facing = Player.RIGHT;
    movingDir = 0;
    collisionBits = 3;
    crouching = false;
    runningSpeed = false;
    absSpeed = 0;
    gravity = 0;
    fallGravity = 0x28;
    jumpOriginY = 0;
    maxLeft = 0;
    maxRight = 0;
    friction = 0;
    previousJump = false;
    previousRun = false;

    runTimer = 0;
    sideTimer = 0;
    bounceTimer = 0;
    climbTimer = 0;
    stompTimer = 0;
    injuryTimer = 0;
    starTimer = 0;
    stompChain = 0;

    animationFrame = 0;
    animationTimer = 0;
    animationDelay = 7;
    column = Player.IDLE;
    pressedDirection = 0;
    throwTimer = 0;
    fireballCount = 0;

    /** Se dibuja detrás de los bloques (dentro de un caño o del castillo). */
    behind = false;
    scroll = 0;
    previousX = 0;

    constructor(level) {
        this.level = level;
    }

    getX() {
        return this.posX >> 4;
    }

    getY() {
        return this.posY >> 8;
    }

    getSpeedX() {
        return this.speedX >> 8;
    }

    getSpeedY() {
        return this.speedY >> 8;
    }

    isSmall() {
        return this.status === Player.SMALL;
    }

    isStarred() {
        return this.starTimer > 0;
    }

    isRightBlocked() {
        return (this.collisionBits & Player.RIGHT) === 0;
    }

    /** Coloca a Mario quieto en un punto; conserva su tamaño. */
    place(x, y) {
        this.posX = x << 4;
        this.posY = y << 8;
        this.speedX = 0;
        this.speedY = 0;
        this.absSpeed = 0;
        this.state = Player.GROUND;
        this.facing = Player.RIGHT;
        this.movingDir = 0;
        this.collisionBits = 3;
        this.crouching = false;
        this.runningSpeed = false;
        this.fallGravity = 0x28;
        this.gravity = 0x28;
        this.behind = false;
        this.previousX = 0;
        this.animationFrame = 0;
    }

    moveY(pixels) {
        this.posY += pixels << 8;
    }

    setX(x) {
        this.posX = (x << 4) | (this.posX & 15);
    }

    setSpeedX(speed) {
        this.speedX = (speed << 8) | (this.speedX & 0xff);
    }

    setSpeedY(speed) {
        this.speedY = (speed << 8) | (this.speedY & 0xff);
    }

    bounce() {
        this.setSpeedY(-4);
    }

    getBounds() {
        if (this.isSmall()) {
            return new Rectangle(this.getX() + 3, this.getY() + 20, 11, 13);
        }
        const top = this.crouching ? 20 : 8;
        return new Rectangle(this.getX() + 2, this.getY() + top, 13, 33 - top);
    }

    tickTimers(interval) {
        this.runTimer = Math.max(0, this.runTimer - 1);
        this.sideTimer = Math.max(0, this.sideTimer - 1);
        this.bounceTimer = Math.max(0, this.bounceTimer - 1);
        this.climbTimer = Math.max(0, this.climbTimer - 1);
        this.stompTimer = Math.max(0, this.stompTimer - 1);
        this.animationTimer = Math.max(0, this.animationTimer - 1);
        this.throwTimer = Math.max(0, this.throwTimer - 1);
        if (interval) {
            this.injuryTimer = Math.max(0, this.injuryTimer - 1);
            this.starTimer = Math.max(0, this.starTimer - 1);
        }
    }

    // ------------------------------------------------------------ movimiento

    update(keys) {
        let direction = keys.direction();
        let down = keys.down;
        const up = keys.up;
        if (down && this.state === Player.GROUND && direction !== 0) {
            direction = 0;
            down = false;
        }

        if (this.isSmall()) {
            this.crouching = false;
        } else if (this.state === Player.GROUND) {
            this.crouching = down;
        }

        this.pressedDirection = direction;
        this.applyPhysics(keys, direction, up, down);
        if (this.state !== Player.CLIMBING) {
            this.climbTimer = 0x18;
        }
        this.scroll = 0;
        switch (this.state) {
            case Player.GROUND:
                this.updateAnimationSpeed(keys);
                if (direction !== 0) {
                    this.facing = direction;
                }
                this.applyFriction(direction);
                this.moveHorizontally();
                break;
            case Player.JUMPING:
                if (this.getSpeedY() >= 0 || !(keys.jump && this.previousJump) && this.jumpOriginY - this.getY() >= 1) {
                    this.gravity = this.fallGravity;
                }
                this.moveInAir(direction);
                break;
            case Player.FALLING:
                this.gravity = this.fallGravity;
                this.moveInAir(direction);
                break;
            default:
                this.climb(direction);
                break;
        }

        if (this.getSpeedX() !== 0) {
            this.movingDir = this.getSpeedX() > 0 ? Player.RIGHT : Player.LEFT;
        }
        this.updateScroll(direction);
        this.checkBlocks(down);
        this.previousX = this.getX();
        this.previousJump = keys.jump;
    }

    /** Salto de la muerte: sin colisiones ni control. */
    updateDying() {
        this.gravity = 0x28;
        this.moveVertically();
    }

    applyPhysics(keys, direction, up, down) {
        if (this.state === Player.CLIMBING) {
            this.speedY = up ? -0x100 + 0x20 : down ? 0x1ff : 0;
            this.animationDelay = up ? 8 : 4;
            return;
        }

        if (keys.jump && !this.previousJump && this.state === Player.GROUND) {
            let i = 0;
            while (i < Player.JUMP_SPEED_LIMITS.length && this.absSpeed >= Player.JUMP_SPEED_LIMITS[i]) {
                i++;
            }
            this.posY &= ~0xff;
            this.jumpOriginY = this.getY();
            this.state = Player.JUMPING;
            this.gravity = Player.JUMP_GRAVITY[i];
            this.fallGravity = Player.FALL_GRAVITY[i];
            this.speedY = Player.JUMP_SPEED[i] << 8;
            this.level.play(this.isSmall() ? SoundManager.JUMP_SMALL : SoundManager.JUMP);
        }

        let run;
        if (this.state !== Player.GROUND) {
            run = this.absSpeed >= 0x19;
        } else if (direction !== this.movingDir) {
            run = false;
        } else if (keys.run) {
            this.runTimer = 10;
            run = true;
        } else {
            run = this.runTimer > 0;
        }
        this.maxRight = run ? Player.MAX_RUN : Player.MAX_WALK;
        this.maxLeft = -this.maxRight;
        this.friction = Player.FRICTION[run ? 0 : this.runningSpeed || this.absSpeed >= 0x21 ? 2 : 1];
        if (this.facing !== this.movingDir) {
            this.friction *= 2;
        }
    }

    updateAnimationSpeed(keys) {
        if (this.absSpeed >= 0x1c) {
            this.runningSpeed = true;
            this.animationDelay = Player.ANIMATION_DELAY[0];
            return;
        }
        if (keys.anyButJump()) {
            if (keys.direction() === this.movingDir) {
                this.runningSpeed = false;
            } else if (this.absSpeed < 0x0b) {
                this.movingDir = this.facing;
                this.speedX = 0;
            }
        }
        this.animationDelay = Player.ANIMATION_DELAY[this.absSpeed >= 0x0e ? 1 : 2];
    }

    applyFriction(direction) {
        const allowed = direction & this.collisionBits;
        if (allowed === 0 && this.getSpeedX() === 0) {
            this.absSpeed = 0;
            return;
        }
        const toRight = allowed === 0 ? this.getSpeedX() < 0 : allowed === Player.RIGHT;
        if (toRight) {
            this.speedX += this.friction;
            if (this.getSpeedX() >= this.maxRight) {
                this.setSpeedX(this.maxRight);
            }
        } else {
            this.speedX -= this.friction;
            if (this.getSpeedX() < this.maxLeft) {
                this.setSpeedX(this.maxLeft);
            }
        }
        this.absSpeed = Math.abs(this.getSpeedX());
    }

    moveHorizontally() {
        const before = this.getX();
        this.posX += this.getSpeedX();
        this.scroll = this.getX() - before;
    }

    moveInAir(direction) {
        if (direction !== 0) {
            this.applyFriction(direction);
        }
        this.moveHorizontally();
        this.moveVertically();
    }

    moveVertically() {
        this.posY += this.speedY;
        this.speedY = Level.applyGravity(this.speedY, this.gravity, 4);
    }

    climb(direction) {
        this.posY += this.speedY;
        if ((direction & this.collisionBits) === 0) {
            this.climbTimer = 0;
        } else if (this.climbTimer === 0) {
            // Pasa al otro lado del mástil
            this.climbTimer = 0x18;
            const toRight = direction === Player.RIGHT;
            const step = toRight ? (this.facing === Player.RIGHT ? 14 : 4) : (this.facing === Player.RIGHT ? -4 : -14);
            this.setX(this.getX() + step);
            this.facing = direction === Player.RIGHT ? Player.LEFT : Player.RIGHT;
        }
    }

    updateScroll(direction) {
        if (!this.level.isScrollLocked() && this.sideTimer === 0 && this.scroll > 0) {
            this.level.scroll(this.scroll, this.previousX);
        }
        const cameraX = this.level.getCameraX();
        // Quieto contra el borde también pierde el impulso que llevaba
        if (this.getX() <= cameraX) {
            this.setX(cameraX);
            if (direction !== Player.RIGHT) {
                this.setSpeedX(0);
            }
        } else if (this.getX() >= cameraX + Level.WIDTH - 16) {
            this.setX(cameraX + Level.WIDTH - 17);
            if (direction !== Player.LEFT) {
                this.setSpeedX(0);
            }
        }
    }

    // ------------------------------------------------- colisiones con bloques

    checkBlocks(down) {
        if (this.state === Player.GROUND || this.state === Player.CLIMBING) {
            this.state = Player.FALLING;
        }
        let y = this.getY();
        if (y < 0 || y >= 256) {
            return;
        }
        this.collisionBits = 3;
        if (y >= 0xcf) {
            return;
        }
        const tiles = this.level.getTiles();
        const low = this.isSmall() || this.crouching;

        if (y >= (low ? 0x10 : 0x20)) {
            const headX = this.getX() + 8;
            const headY = y + (low ? 0x12 : 4);
            const head = tiles.atPixel(headX, headY);
            if (head === TileManager.COIN) {
                this.level.takeCoin(headX, headY);
                return;
            }
            if (head !== TileManager.EMPTY && !TileManager.isPole(head) && this.getSpeedY() < 0 && (y & 15) >= 4) {
                if (!TileManager.isBumpable(head)) {
                    this.level.play(SoundManager.BUMP);
                    this.setSpeedY(1);
                } else if (this.bounceTimer > 0) {
                    this.setSpeedY(1);
                } else {
                    this.bounceTimer = 0x10;
                    this.setSpeedY(this.level.hitBlock(headX >> 4, headY >> 4) ? -2 : 0);
                }
            }
        }

        y = this.getY();
        const feetY = y + 32;
        const leftFoot = tiles.atPixel(this.getX() + 3, feetY);
        const rightFoot = tiles.atPixel(this.getX() + 12, feetY);
        if (leftFoot === TileManager.COIN) {
            this.level.takeCoin(this.getX() + 3, feetY);
            return;
        }
        if (leftFoot === TileManager.EMPTY && rightFoot === TileManager.COIN) {
            this.level.takeCoin(this.getX() + 12, feetY);
            return;
        }
        const foot = leftFoot !== TileManager.EMPTY ? leftFoot : rightFoot;
        if (TileManager.isSolid(foot) && this.getSpeedY() >= 0) {
            if ((y & 15) >= 5) {
                this.blockMovement(this.movingDir);
                return;
            }
            this.posY = ((y & ~15) << 8) | (this.posY & 0xff);
            this.speedY = 0;
            this.stompChain = 0;
            this.state = Player.GROUND;
            if (down && leftFoot === TileManager.PIPE_TOP_LEFT && rightFoot === TileManager.PIPE_TOP_RIGHT) {
                this.level.enterPipe(this.getX() >> 4);
            }
        }

        this.checkSides(tiles, low);
    }

    landOn(platform) {
        if (this.speedY < 0 || !platform.holds(this.getX() + 3, this.getX() + 12, this.getY() + 32)) {
            return;
        }
        this.posY = (platform.getY() - 32) << 8;
        this.speedY = 0;
        this.stompChain = 0;
        this.state = Player.GROUND;
    }

    checkSides(tiles, low) {
        for (let side = Player.LEFT; side >= Player.RIGHT; side--) {
            const y = this.getY();
            const x = this.getX() + (side === Player.LEFT ? 2 : 13);
            if (y >= 0x20) {
                const upper = tiles.atPixel(x, y + (low ? 24 : 8));
                if (upper !== TileManager.EMPTY && upper !== TileManager.SIDE_PIPE_TOP && !TileManager.isPole(upper)) {
                    this.touchSide(upper, side, x, y + (low ? 24 : 8));
                    return;
                }
            }
            if (y < 8 || y >= 0xd0) {
                return;
            }
            const lower = tiles.atPixel(x, y + 24);
            if (lower !== TileManager.EMPTY) {
                this.touchSide(lower, side, x, y + 24);
                return;
            }
        }
    }

    touchSide(tile, side, x, y) {
        if (tile === TileManager.HIDDEN_1UP) {
            return;
        }
        if (TileManager.isPole(tile)) {
            const offset = this.getX() & 15;
            if (offset >= 6 && offset < 10) {
                this.level.touchPole(this.getY());
                this.holdPole(x >> 4);
            }
        } else if (tile === TileManager.COIN) {
            this.level.takeCoin(x, y);
        } else if (tile === TileManager.SIDE_PIPE_BOTTOM && this.state === Player.GROUND && this.facing === Player.RIGHT) {
            this.level.enterSidePipe();
        } else {
            this.blockMovement(side);
        }
    }

    holdPole(col) {
        this.state = Player.CLIMBING;
        this.speedX = 0;
        this.setX(col * 16 + (this.facing === Player.RIGHT ? -7 : 7));
    }

    /** Frena contra una pared y empuja un pixel hacia afuera. */
    blockMovement(side) {
        const pushing = side === Player.RIGHT ? this.getSpeedX() >= 0 : this.getSpeedX() < 1;
        if (pushing) {
            this.sideTimer = 0x10;
            this.setSpeedX(0);
            this.setX(this.getX() + (side === Player.RIGHT ? -1 : 1));
        }
        this.collisionBits &= ~(side === Player.RIGHT ? Player.RIGHT : Player.LEFT);
    }

    /** Dentro del caño lateral avanza a velocidad fija hasta quedar alineado. */
    updateSidePipe() {
        const aligned = (this.getX() & 15) === 0;
        this.setSpeedX(aligned ? 0 : 8);
        this.update(aligned ? Input.NONE : Input.WALK_RIGHT);
    }

    // ------------------------------------------------------- bolas de fuego

    updateFire(input) {
        const pressed = input.run && !this.previousRun;
        this.previousRun = input.run;
        if (this.status !== Player.FIRE || !pressed || this.crouching || this.state === Player.CLIMBING || this.getY() < 0 || this.getY() >= 256) {
            return;
        }
        if (this.level.throwFireball(this.fireballCount & 1, this.getX() + 4, this.getY(), this.facing === Player.RIGHT)) {
            this.fireballCount++;
            this.throwTimer = this.animationDelay;
            this.animationTimer = Math.max(0, this.animationDelay - 1);
        }
    }

    // --------------------------------------------------------------- estados

    startDying() {
        this.speedX = 0;
        this.speedY = -4 << 8;
        this.state = Player.JUMPING;
        this.crouching = false;
    }

    // --------------------------------------------------------------- dibujo

    draw(ctx, cameraX) {
        const mode = this.level.getMode();
        const frame = this.level.getFrame();
        if (this.injuryTimer > 0 && (frame & 1) === 1) {
            return;
        }

        let big = !this.isSmall();
        let column = this.column;
        if (mode === Level.Mode.DYING) {
            column = Player.DEAD;
            big = false;
        } else if (mode === Level.Mode.GROWING || mode === Level.Mode.SHRINKING) {
            const step = this.level.getSizeChangeStep();
            const growing = mode === Level.Mode.GROWING;
            if (step < 0) {
                column = Player.IDLE;
                big = !growing;
            } else if (growing) {
                const size = Player.GROW_FRAMES[Math.min(step, 9)];
                column = size === 1 ? Player.MIDDLE : Player.IDLE;
                big = size === 2;
            } else {
                column = Player.SWIM;
                big = Player.SHRINK_FRAMES[Math.min(step, 9)] === 0;
            }
        }

        const sheet = Sprites.get('mario', Sprites.PALETTE_MARIO, this.currentPalette(mode, frame));
        Sprites.drawPart(ctx, sheet, column * 16, big ? 0 : 32, 16, 32,
            this.getX() - cameraX, this.getY() + 1, this.facing === Player.LEFT);
    }

    currentPalette(mode, frame) {
        const base = this.status === Player.FIRE ? Sprites.PALETTE_FIRE : Sprites.PALETTE_MARIO;
        if (mode === Level.Mode.FIRE_CHANGE) {
            return Sprites.cyclingPalette(frame >> 2, base);
        }
        if (this.isStarred()) {
            return Sprites.cyclingPalette(this.starTimer >= 8 ? frame >> 1 : frame >> 3, base);
        }
        return base;
    }

    /** Avanza la animación una vez por cuadro, sin depender de cuántas veces se dibuje. */
    updateFrame() {
        this.column = this.chooseFrame();
    }

    chooseFrame() {
        if (this.throwTimer > 0 && !this.isSmall()) {
            return Player.THROW;
        }
        if (this.state === Player.CLIMBING) {
            return this.speedY === 0 ? Player.CLIMB : Player.CLIMB + this.advanceAnimation(2);
        }
        if (this.state === Player.FALLING) {
            return Player.WALK + this.animationFrame % 3;
        }
        if (this.crouching) {
            this.animationFrame = 0;
            return Player.CROUCH;
        }
        if (this.state === Player.JUMPING) {
            this.animationFrame = 0;
            return Player.JUMP;
        }
        if (this.getSpeedX() === 0 && this.pressedDirection === 0) {
            this.animationFrame = 0;
            return Player.IDLE;
        }
        if (this.absSpeed >= 9 && this.movingDir !== this.facing) {
            this.animationFrame = 0;
            return Player.SKID;
        }
        return Player.WALK + this.advanceAnimation(3);
    }

    advanceAnimation(count) {
        const current = this.animationFrame % count;
        if (this.animationTimer === 0 && !this.level.isFrozen()) {
            this.animationTimer = this.animationDelay;
            this.animationFrame = (current + 1) % count;
        }
        return current;
    }
}
