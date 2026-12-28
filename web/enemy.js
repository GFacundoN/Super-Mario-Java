import { Level } from './level.js';
import { TileManager } from './tileManager.js';
import { Sprites } from './sprites.js';
import { SoundManager } from './soundManager.js';
import { Rectangle } from './rectangle.js';

const Type = Object.freeze({
    GOOMBA: 'GOOMBA', KOOPA: 'KOOPA'
});

/** Estados propios del enemigo, como en el original. */
const State = Object.freeze({
    WALKING: 'WALKING', FALLING: 'FALLING', STUNNED: 'STUNNED', UPSIDE_DOWN: 'UPSIDE_DOWN',
    STOMPED: 'STOMPED', SLIDING: 'SLIDING', SLIDING_FALLING: 'SLIDING_FALLING',
    DEFEATED: 'DEFEATED'
});

/**
 * Goomba o Koopa Troopa, que puede tener alas. El origen es el de una figura de
 * 24 px de alto; el Goomba ocupa los 16 de abajo.
 */
export class Enemy {
    static Type = Type;

    static WALK_SPEED = 8;
    static SHELL_SPEED = 0x30;
    static GRAVITY = 0x3d;
    static HOVER_SPEED = 0x80;
    static HOVER_RANGE = 64;

    level = null;
    type = null;

    posX = 0;
    posY = 0;
    speedX = -Enemy.WALK_SPEED;
    speedY = 0;
    movingRight = false;
    state = State.WALKING;
    timer = 0;
    shellChain = 0;
    touchingPlayer = false;
    removed = false;
    touching = new Set();

    constructor(level, type, x, y, staysOnPlatform = false, flying = false) {
        this.level = level;
        this.type = type;
        this.staysOnPlatform = staysOnPlatform;
        this.flying = flying;
        this.posX = x << 4;
        this.posY = y << 8;
        this.hoverTop = y;
        if (flying) {
            this.speedX = 0;
            this.speedY = Enemy.HOVER_SPEED;
        }
    }

    getX() {
        return this.posX >> 4;
    }

    getY() {
        return this.posY >> 8;
    }

    isRemoved() {
        return this.removed;
    }

    isDefeated() {
        return this.state === State.DEFEATED;
    }

    isStomped() {
        return this.state === State.STOMPED || this.state === State.UPSIDE_DOWN;
    }

    /** Goomba ya pisado, aunque todavía esté cayendo. */
    isFlat() {
        return this.type === Type.GOOMBA && (this.isStomped() || this.state === State.STUNNED);
    }

    /** Caparazón en movimiento. */
    isSliding() {
        return this.state === State.SLIDING || this.state === State.SLIDING_FALLING;
    }

    isMovingRight() {
        return this.movingRight;
    }

    remove() {
        this.removed = true;
    }

    getBounds() {
        return this.type === Type.GOOMBA
            ? new Rectangle(this.getX() + 3, this.getY() + 14, 11, 7)
            : new Rectangle(this.getX() + 2, this.getY() + 9, 13, 13);
    }

    tickInterval() {
        this.timer = Math.max(0, this.timer - 1);
    }

    update() {
        if (this.state !== State.DEFEATED && !this.flying) {
            this.checkBlocks();
        }
        if ((this.level.getFrame() & 1) === 1) {
            this.checkOtherEnemies();
        } else {
            this.checkPlayer();
        }
        if (!this.level.isFrozen() && !this.removed) {
            this.move();
        }
        const cameraX = this.level.getCameraX();
        if (this.getX() < cameraX - 72 || this.getX() > cameraX + Level.WIDTH + 72 || this.getY() >= 256) {
            this.removed = true;
        }
    }

    // ------------------------------------------------------------ movimiento

    move() {
        if (this.flying) {
            this.hover();
            return;
        }
        switch (this.state) {
            case State.WALKING:
            case State.SLIDING:
                this.posX += this.speedX;
                break;
            case State.FALLING:
            case State.STUNNED:
            case State.DEFEATED:
                this.fall();
                this.posX += this.speedX;
                break;
            case State.SLIDING_FALLING:
                this.fall();
                this.posX += this.speedX > 0 ? this.speedX - 0x18 : this.speedX + 0x18;
                break;
            default:
                this.waitOnGround();
                break;
        }
    }

    hover() {
        this.posY += this.speedY;
        if (this.getY() <= this.hoverTop) {
            this.speedY = Enemy.HOVER_SPEED;
        } else if (this.getY() >= this.hoverTop + Enemy.HOVER_RANGE) {
            this.speedY = -Enemy.HOVER_SPEED;
        }
        this.movingRight = this.level.getPlayer().getX() > this.getX();
    }

    fall() {
        this.posY += this.speedY;
        this.speedY = Level.applyGravity(this.speedY, Enemy.GRAVITY, 3);
    }

    /** Goomba aplastado que desaparece o caparazón que vuelve a caminar. */
    waitOnGround() {
        if (this.timer === 0) {
            this.state = State.WALKING;
            this.movingRight = (this.level.getFrame() & 1) === 0;
            this.speedX = this.movingRight ? Enemy.WALK_SPEED : -Enemy.WALK_SPEED;
        } else if (this.timer <= 0x0e && this.type === Type.GOOMBA) {
            this.removed = true;
        }
    }

    checkBlocks() {
        const y = this.getY();
        if (y < 6 || y >= 194) {
            return;
        }
        const tiles = this.level.getTiles();
        const footX = this.getX() + 8;
        const footY = y + 24;
        const below = tiles.atPixel(footX, footY);
        if (below === TileManager.BUMPING) {
            tiles.set(footX >> 4, footY >> 4, TileManager.EMPTY);
            this.bumpFromBelow();
            return;
        }
        const offset = (y & 15) - 8;
        if (TileManager.isSolid(below) && offset >= 0 && offset < 5) {
            this.land();
        } else {
            this.startFalling();
        }
        if (this.state !== State.STOMPED && this.state !== State.UPSIDE_DOWN) {
            this.checkSides(tiles);
        }
    }

    startFalling() {
        if (this.state === State.WALKING) {
            this.state = State.FALLING;
        } else if (this.state === State.SLIDING) {
            this.state = State.SLIDING_FALLING;
        } else if (this.isStomped()) {
            // Pisado en el aire: termina de caer antes de quedarse quieto
            this.state = State.STUNNED;
        }
    }

    land() {
        switch (this.state) {
            case State.FALLING:
                this.snapToGround();
                this.state = State.WALKING;
                if (this.type === Type.KOOPA && this.movingRight === this.getX() - this.level.getPlayer().getX() >= 0) {
                    this.turnAround();
                }
                break;
            case State.SLIDING_FALLING:
                this.snapToGround();
                this.state = State.SLIDING;
                break;
            case State.STUNNED:
                this.snapToGround();
                this.state = State.UPSIDE_DOWN;
                this.timer = 0x10;
                break;
            default:
                break;
        }
    }

    snapToGround() {
        this.posY = ((this.getY() & ~15) | 8) << 8;
        this.speedY = 0;
    }

    checkSides(tiles) {
        if (this.getY() < 0x20) {
            return;
        }
        const side = tiles.atPixel(this.getX() + (this.movingRight ? 16 : 0), this.getY() + 20);
        if (TileManager.isSolid(side)) {
            if (this.isSliding()) {
                this.level.play(SoundManager.BUMP);
            }
            this.turnAround();
        } else if (this.staysOnPlatform && this.state === State.WALKING
                && !TileManager.isSolid(tiles.atPixel(this.getX() + (this.movingRight ? 14 : 2), this.getY() + 24))) {
            this.turnAround();
        }
    }

    turnAround() {
        this.speedX = -this.speedX;
        this.movingRight = !this.movingRight;
    }

    // -------------------------------------------------------------- golpes

    /** Golpe desde el bloque de abajo: el Goomba muere y el Koopa queda dado vuelta. */
    bumpFromBelow() {
        if (this.type === Type.GOOMBA) {
            this.defeat();
        } else {
            this.launch();
            this.state = State.STUNNED;
        }
        this.level.addScore(1, this);
    }

    /** Muerte por caparazón, bola de fuego, estrella o bloque. */
    defeat() {
        this.launch();
        this.state = State.DEFEATED;
        this.level.countKill();
        this.level.play(SoundManager.KICK_KILL);
    }

    defeatWithPoints() {
        this.defeat();
        this.level.addScore(this.type === Type.GOOMBA ? 1 : 2, this);
    }

    launch() {
        this.flying = false;
        this.posY -= 2 << 8;
        this.speedY = -3 << 8;
        this.movingRight = this.getX() >= this.level.getPlayer().getX();
        this.speedX = this.movingRight ? 0x10 : -0x10;
    }

    stomp() {
        const player = this.level.getPlayer();
        this.level.play(SoundManager.STOMP);
        player.stompChain++;
        this.level.addScore(player.stompChain + player.stompTimer, this);
        player.stompTimer++;
        player.bounce();
        if (this.flying) {
            this.loseWings();
            return;
        }
        this.state = State.STOMPED;
        this.shellChain = 0;
        this.timer = 0x10;
        if (this.type === Type.GOOMBA) {
            this.level.countKill();
        }
    }

    loseWings() {
        this.flying = false;
        this.state = State.FALLING;
        this.speedX = this.movingRight ? Enemy.WALK_SPEED : -Enemy.WALK_SPEED;
        this.speedY = 0;
    }

    kick() {
        const player = this.level.getPlayer();
        this.level.play(SoundManager.KICK_KILL);
        let points = 3 + player.stompChain;
        if (this.timer < 3) {
            // Más puntos cuanto más cerca está de despertarse
            points = [10, 6, 4][this.timer];
        }
        this.state = State.SLIDING;
        this.movingRight = this.getX() >= player.getX();
        this.speedX = this.movingRight ? Enemy.SHELL_SPEED : -Enemy.SHELL_SPEED;
        this.level.addScore(points, this);
    }

    checkPlayer() {
        const player = this.level.getPlayer();
        if (this.level.getMode() !== Level.Mode.PLAYING || this.state === State.DEFEATED || !this.isFullyVisible()
                || player.getY() < 0 || player.getY() >= 0xe0) {
            return;
        }
        if (!this.getBounds().intersects(player.getBounds())) {
            this.touchingPlayer = false;
            return;
        }
        if (player.isStarred()) {
            this.defeatWithPoints();
            return;
        }
        if (this.touchingPlayer) {
            return;
        }
        this.touchingPlayer = true;

        if (this.state === State.STUNNED || this.isStomped()) {
            if (this.type === Type.KOOPA) {
                this.kick();
            }
            return;
        }
        if (player.getSpeedY() > 0 || player.stompTimer > 0) {
            this.stomp();
        } else if (player.injuryTimer === 0) {
            const playerOnRight = player.getX() >= this.getX();
            if (playerOnRight !== this.movingRight) {
                this.turnAround();
            }
            this.level.hurtPlayer();
        }
    }

    isFullyVisible() {
        const screenX = this.getX() - this.level.getCameraX();
        return screenX >= 0 && screenX <= Level.WIDTH - 16;
    }

    checkOtherEnemies() {
        if (!this.isFullyVisible() || this.state === State.DEFEATED) {
            return;
        }
        for (const other of this.level.getEnemies()) {
            if (other === this) {
                break;
            }
            if (other.removed || other.state === State.DEFEATED || !other.isFullyVisible()) {
                continue;
            }
            if (!this.getBounds().intersects(other.getBounds())) {
                this.touching.delete(other);
            } else if (this.isSliding() || other.isSliding()) {
                this.hitByShell(other);
            } else if (!this.touching.has(other)) {
                this.touching.add(other);
                this.turnAround();
                other.turnAround();
            }
        }
    }

    hitByShell(other) {
        if (this.isSliding() && other.isSliding()) {
            other.defeatWithPoints();
            this.defeatWithPoints();
            return;
        }
        const shell = this.isSliding() ? this : other;
        const victim = this.isSliding() ? other : this;
        victim.defeat();
        this.level.addScore(shell.shellChain + 4, victim);
        shell.shellChain++;
    }

    // --------------------------------------------------------------- dibujo

    draw(ctx, cameraX) {
        const x = this.getX() - cameraX;
        const y = this.getY() + 1;
        const frame = this.level.getFrame();
        const step = !this.level.isFrozen() && (frame & 8) !== 0;
        if (this.type === Type.GOOMBA) {
            if (this.isFlat()) {
                Sprites.draw(ctx, Sprites.get('goomba_aplastado'), x, y + 16, false, false);
            } else {
                Sprites.draw(ctx, Sprites.get(step ? 'goomba2' : 'goomba1'), x, y + 8, false, this.isDefeated());
            }
            return;
        }
        if (this.state === State.WALKING || this.state === State.FALLING) {
            Sprites.draw(ctx, this.sprite(step ? 'koopa2' : 'koopa1'), x, y, this.movingRight, false);
            if (this.flying) {
                Sprites.draw(ctx, Sprites.get(step ? 'ala2' : 'ala1'), this.movingRight ? x - 2 : x + 8, y + 3, this.movingRight, false);
            }
            return;
        }
        const wakingUp = this.isStomped() && this.timer < 5 && (frame & 8) !== 0;
        const shell = this.sprite(wakingUp ? 'caparazon_patas' : 'caparazon');
        const upsideDown = this.isDefeated() || this.state === State.STUNNED || this.state === State.UPSIDE_DOWN;
        Sprites.draw(ctx, shell, x, y + 8, false, upsideDown);
    }

    sprite(name) {
        return this.staysOnPlatform ? Sprites.get(name, Sprites.PALETTE_GREEN, Sprites.PALETTE_RED) : Sprites.get(name);
    }
}
