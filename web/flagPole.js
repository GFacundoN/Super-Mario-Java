import { FloatingScore } from './floatingScore.js';
import { Sprites } from './sprites.js';

/** Bandera de la meta: baja junto con Mario y muestra el puntaje según la altura. */
export class FlagPole {
    static HEIGHTS = [0x18, 0x22, 0x50, 0x68, 0x90];
    static SCORES = [5000, 2000, 800, 400, 100];

    x = 0;
    posY = 0x30 << 8;
    scoreY = 0xb0 << 8;
    score = 0;

    constructor(col) {
        this.x = col * 16;
    }

    touch(playerY) {
        let i = FlagPole.HEIGHTS.length - 1;
        while (i > 0 && playerY < FlagPole.HEIGHTS[i]) {
            i--;
        }
        this.score = FlagPole.SCORES[i];
    }

    /** Baja un paso; devuelve true cuando terminó. */
    slide(playerY) {
        if (this.posY >> 8 >= 0xaa || playerY >= 0xa2) {
            return true;
        }
        this.posY += 0x1ff;
        this.scoreY -= 0x1ff;
        return false;
    }

    getScore() {
        return this.score;
    }

    draw(ctx, cameraX) {
        ctx.drawImage(Sprites.get('bandera'), this.x - 8 - cameraX, (this.posY >> 8) + 1);
        if (this.score > 0) {
            FloatingScore.drawText(ctx, String(this.score), this.x + 12 - cameraX, this.scoreY >> 8);
        }
    }
}
