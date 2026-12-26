import { Level } from './level.js';
import { TileManager } from './tileManager.js';
import { Sprites } from './sprites.js';
import { SoundManager } from './soundManager.js';
import { Rectangle } from './rectangle.js';


export class Fireball {
    level = null;
    x = 0;
    posY = 0;
    speedX = 0;
    speedY = 4 << 8;
    bouncing = false;
    explosion = -1;
    removed = false;

    constructor(level, x, y, toRight) {
        this.level = level;
        this.x = x;
        this.posY = y << 8;
        this.speedX = toRight ? 4 : -4;
    }

    isRemoved() {
        return this.removed;
    }

    isExploding() {
        return this.explosion >= 0;
    }

    getY() {
        return this.posY >> 8;
    }

    update() {
        if (this.isExploding()) {
            this.explosion++;
            this.removed = this.explosion >= 6;
            return;
        }
        this.posY += this.speedY;
        this.speedY = Level.applyGravity(this.speedY, 0x50, 3);
        this.x += this.speedX;
        this.checkBlocks();
        const screenX = this.x - this.level.getCameraX();
        if (screenX < 0 || screenX > Level.WIDTH - 8 || this.getY() >= Level.HEIGHT) {
            this.removed = true;
        } else if (!this.isExploding() && (this.level.getFrame() & 1) === 0) {
            this.checkEnemies();
        }
    }

    checkBlocks() {
        if (this.getY() < 0x18 || !TileManager.isSolid(this.level.getTiles().atPixel(this.x + 4, this.getY() + 8))) {
            this.bouncing = false;
        } else if (this.speedY < 0 || this.bouncing) {
            this.explosion = 0;
            this.level.play(SoundManager.BUMP);
        } else {
            this.speedY = (-3 << 8) | (this.speedY & 0xff);
            this.bouncing = true;
            this.posY = (this.getY() & ~7) << 8;
        }
    }

    checkEnemies() {
        const bounds = new Rectangle(this.x, this.getY(), 9, 9);
        for (const enemy of this.level.getEnemies()) {
            if (!enemy.isRemoved() && !enemy.isDefeated() && !enemy.isFlat() && bounds.intersects(enemy.getBounds())) {
                enemy.defeatWithPoints();
                this.explosion = 0;
                return;
            }
        }
    }

    draw(ctx, cameraX) {
        const screenX = this.x - cameraX;
        if (this.isExploding()) {
            ctx.drawImage(Sprites.get('explosion' + ((Math.min(this.explosion, 5) >> 1) + 1)), screenX - 4, this.getY() - 3);
        } else {
            const turn = this.level.getFrame() >> 2 & 3;
            Sprites.draw(ctx, Sprites.get('bola'), screenX, this.getY() + 1, turn >= 2, turn === 1 || turn === 2);
        }
    }
}
