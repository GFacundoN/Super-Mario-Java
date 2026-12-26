import { Level } from './level.js';
import { TileManager } from './tileManager.js';
import { Sprites } from './sprites.js';
import { Rectangle } from './rectangle.js';

const Type = Object.freeze({
    MUSHROOM: 'MUSHROOM', FIRE_FLOWER: 'FIRE_FLOWER', STAR: 'STAR', ONE_UP: 'ONE_UP'
});

/** Hongo, flor de fuego, estrella o vida que sale de un bloque. */
export class PowerUp {
    static Type = Type;

    static RISE_STEPS = 17;
    /** Los primeros pasos quedan ocultos mientras el bloque rebota. */
    static HIDDEN_STEPS = 5;

    level = null;
    type = null;
    posX = 0;
    posY = 0;
    speedX = 0x10;
    speedY = 0;
    risen = 0;
    blockTop = 0;
    falling = false;
    removed = false;

    constructor(level, type, blockX, blockY) {
        this.level = level;
        this.type = type;
        this.posX = blockX << 4;
        this.posY = (blockY - 8) << 8;
        this.blockTop = blockY;
    }

    getX() {
        return this.posX >> 4;
    }

    getY() {
        return this.posY >> 8;
    }

    isRising() {
        return this.risen < PowerUp.RISE_STEPS;
    }

    isRemoved() {
        return this.removed;
    }

    getBounds() {
        return new Rectangle(this.getX() + 2, this.getY() + 9, 13, 13);
    }

    update() {
        if (this.isRising()) {
            if ((this.level.getFrame() & 3) === 0) {
                this.posY -= 1 << 8;
                this.risen++;
            }
            if (this.risen < PowerUp.HIDDEN_STEPS) {
                return;
            }
        } else if (!this.level.isFrozen()) {
            if (this.type === Type.STAR) {
                this.bounceAlong();
            } else if (this.type !== Type.FIRE_FLOWER) {
                if (this.falling) {
                    this.fall(0x3d);
                }
                this.posX += this.speedX;
                this.checkBlocks();
            }
        }

        const player = this.level.getPlayer();
        if ((this.level.getFrame() & 1) === 0 && this.level.getMode() === Level.Mode.PLAYING
                && player.getY() >= 0 && player.getY() < 0xe0
                && this.getBounds().intersects(player.getBounds())) {
            this.removed = true;
            this.level.collect(this);
        }
        const cameraX = this.level.getCameraX();
        if (this.getX() < cameraX - 72 || this.getX() > cameraX + Level.WIDTH + 72 || this.getY() >= 256) {
            this.removed = true;
        }
    }

    fall(gravity) {
        this.posY += this.speedY;
        this.speedY = Level.applyGravity(this.speedY, gravity, 3);
    }

    bounceAlong() {
        this.fall(0x1c);
        this.posX += this.speedX;
        if ((this.speedY >> 8) >= 1 && this.getY() < 194 && TileManager.isSolid(this.tileBelow())) {
            this.snapToGround();
            this.speedY = -3 << 8;
        }
        this.checkSides();
    }

    checkBlocks() {
        if (this.getY() < 6 || this.getY() >= 194) {
            return;
        }
        const below = this.tileBelow();
        if (below === TileManager.BUMPING) {
            // Un golpe al bloque de abajo lo hace saltar
            this.level.getTiles().set((this.getX() + 8) >> 4, (this.getY() + 24) >> 4, TileManager.EMPTY);
            this.posY -= 2 << 8;
            this.speedY = -3 << 8;
            this.speedX = this.getX() >= this.level.getPlayer().getX() ? 0x10 : -0x10;
            this.falling = true;
            return;
        }
        const offset = (this.getY() & 15) - 8;
        if (TileManager.isSolid(below) && offset >= 0 && offset < 5) {
            if (this.falling) {
                this.snapToGround();
                this.falling = false;
            }
        } else {
            this.falling = true;
        }
        this.checkSides();
    }

    tileBelow() {
        return this.level.getTiles().atPixel(this.getX() + 8, this.getY() + 24);
    }

    snapToGround() {
        this.posY = ((this.getY() & ~15) | 8) << 8;
        this.speedY = 0;
    }

    checkSides() {
        if (this.getY() < 0x20) {
            return;
        }
        if (TileManager.isSolid(this.level.getTiles().atPixel(this.getX() + (this.speedX > 0 ? 16 : 0), this.getY() + 20))) {
            this.speedX = -this.speedX;
        }
    }

    draw(ctx, cameraX) {
        if (!this.isRising()) {
            this.drawSprite(ctx, cameraX);
        } else if (this.risen >= PowerUp.HIDDEN_STEPS) {
            // Mientras sale sólo se ve lo que asoma por encima del bloque
            ctx.save();
            ctx.beginPath();
            ctx.rect(0, 0, Level.WIDTH, this.blockTop);
            ctx.clip();
            this.drawSprite(ctx, cameraX);
            ctx.restore();
        }
    }

    drawSprite(ctx, cameraX) {
        const base = Sprites.PALETTE_GREEN;
        const cycle = Sprites.cyclingPalette(this.level.getFrame() >> 1, Sprites.PALETTE_MARIO);
        const x = this.getX() - cameraX;
        const y = this.getY() + 9;
        switch (this.type) {
            case Type.MUSHROOM:
                ctx.drawImage(Sprites.get('hongo'), x, y);
                break;
            case Type.ONE_UP:
                ctx.drawImage(Sprites.get('vida'), x, y);
                break;
            case Type.STAR:
                ctx.drawImage(Sprites.get('estrella', Sprites.PALETTE_RED, cycle), x, y);
                break;
            default:
                // Sólo cambia de color la flor, no el tallo
                ctx.drawImage(Sprites.get('flor'), x, y);
                Sprites.drawPart(ctx, Sprites.get('flor', base, cycle), 0, 0, 16, 8, x, y);
                break;
        }
    }
}
