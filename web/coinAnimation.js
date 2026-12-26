import { FloatingScore } from './floatingScore.js';
import { Level } from './level.js';
import { Sprites } from './sprites.js';

/** Moneda que salta de un bloque y se convierte en el cartel de 200 puntos. */
export class CoinAnimation {
    x = 0;
    posY = 0;
    speedY = -5 << 8;
    scoreFrames = 0;

    constructor(blockX, blockY) {
        this.x = blockX + 5;
        this.posY = (blockY - 16) << 8;
    }

    update(frame) {
        if (this.scoreFrames > 0) {
            this.scoreFrames++;
            if ((frame & 1) === 0) {
                this.posY -= 1 << 8;
            }
            return;
        }
        this.posY += this.speedY;
        this.speedY = Level.applyGravity(this.speedY, 0x50, 6);
        if (this.speedY >> 8 >= 5) {
            this.scoreFrames = 1;
        }
    }

    isFinished() {
        return this.scoreFrames >= 0x2f;
    }

    draw(ctx, cameraX, frame) {
        if (this.scoreFrames > 0) {
            FloatingScore.drawText(ctx, '200', this.x - cameraX, this.posY >> 8);
        } else {
            ctx.drawImage(Sprites.get('moneda_salto' + ((frame >> 1 & 3) + 1)), this.x - cameraX, this.posY >> 8);
        }
    }
}
