import { Level } from './level.js';

/** Rebote de un bloque golpeado; al terminar queda el bloque final en el mapa. */
export class BlockBump {
    col = 0;
    row = 0;
    tile = 0;
    posY = 0;
    speedY = -2 << 8;
    finished = false;

    constructor(col, row, tile) {
        this.col = col;
        this.row = row;
        this.tile = tile;
        this.posY = row * 16 << 8;
    }

    update() {
        this.posY += this.speedY;
        this.speedY = Level.applyGravity(this.speedY, 0x50, 8);
        this.finished = (this.getY() & 15) < 5;
    }

    getY() {
        return this.posY >> 8;
    }

    isFinished() {
        return this.finished;
    }
}
