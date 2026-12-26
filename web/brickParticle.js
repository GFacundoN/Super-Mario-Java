import { Level } from './level.js';
import { Sprites } from './sprites.js';

/** Uno de los cuatro pedazos de un ladrillo roto. */
export class BrickParticle {
    x = 0;
    posY = 0;
    speedX = 0;
    speedY = 0;

    constructor(x, y, speedX, speedY) {
        this.x = x;
        this.posY = y << 8;
        this.speedX = speedX;
        this.speedY = speedY << 8;
    }

    update() {
        this.x += this.speedX;
        this.posY += this.speedY;
        this.speedY = Level.applyGravity(this.speedY, 0x50, 8);
    }

    isFinished() {
        return this.posY >> 8 >= Level.HEIGHT;
    }

    draw(ctx, cameraX, frame) {
        const turn = frame >> 2 & 3;
        Sprites.draw(ctx, Sprites.get('pedazo'), this.x - cameraX, this.posY >> 8, turn >= 2, turn === 1 || turn === 2);
    }
}
