import { Sprites } from './sprites.js';
import { SoundManager } from './soundManager.js';

/** Castillo del final, con la bandera que se iza y los fuegos artificiales. */
export class Castle {
    static FIREWORK_X = [0x00, 0x30, 0x60, 0x60, 0x00, 0x20];
    static FIREWORK_Y = [0x60, 0x40, 0x70, 0x40, 0x60, 0x30];
    static FLAG_TOP = 0x71;
    static FIREWORK_FRAMES = 24;

    level = null;
    x = 0;
    flagY = 0x90;
    fireworks = 0;
    firstPosition = 0;
    delay = 0;
    explosion = -1;
    explosionX = 0;
    explosionY = 0;

    constructor(level, col) {
        this.level = level;
        this.x = col * 16;
    }

    /** Si el tiempo termina en 1, 3 o 6 hay esa cantidad de fuegos artificiales. */
    prepareFireworks(time) {
        const digit = time % 10;
        this.fireworks = digit === 1 || digit === 3 || digit === 6 ? digit : 0;
        this.firstPosition = digit === 1 ? 5 : digit === 3 ? 3 : 0;
    }

    /** Iza la bandera y lanza los fuegos; devuelve true cuando terminó. */
    celebrate() {
        if (this.flagY > Castle.FLAG_TOP) {
            this.flagY--;
            return false;
        }
        if (this.explosion >= 0 && ++this.explosion >= Castle.FIREWORK_FRAMES) {
            this.explosion = -1;
            this.level.play(SoundManager.FIREWORK);
            this.level.addPoints(500);
        }
        if (this.delay > 0) {
            this.delay--;
        } else if (this.fireworks > 0) {
            this.fireworks--;
            this.delay = 0x20;
            this.explosion = 0;
            this.explosionX = this.x + 32 - 48 + Castle.FIREWORK_X[this.firstPosition + this.fireworks];
            this.explosionY = Castle.FIREWORK_Y[this.firstPosition + this.fireworks];
        }
        return this.fireworks === 0 && this.explosion < 0 && this.delay === 0;
    }

    drawFlag(ctx, cameraX) {
        if (this.flagY < 0x90) {
            ctx.drawImage(Sprites.get('bandera_castillo'), this.x + 32 - cameraX, this.flagY);
        }
    }

    draw(ctx, cameraX) {
        ctx.drawImage(Sprites.get('castillo'), this.x - cameraX, 128);
    }

    drawFireworks(ctx, cameraX) {
        if (this.explosion >= 0) {
            ctx.drawImage(Sprites.get('explosion' + ((this.explosion >> 3) + 1)), this.explosionX - 4 - cameraX, this.explosionY - 3);
        }
    }
}
