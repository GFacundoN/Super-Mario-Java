import { Sprites } from './sprites.js';
import { loadMap } from './resources.js';

/**
 * Mapa de bloques de 16x16. La primera fila del archivo está a 32 px del borde
 * superior, debajo del marcador.
 */
export class TileManager {
    static SIZE = 16;
    static TOP = 32;

    static EMPTY = '.';
    static GROUND = '#';
    static BRICK = 'B';
    static QUESTION_COIN = '?';
    static QUESTION_POWER_UP = 'M';
    static BRICK_COINS = 'C';
    static BRICK_STAR = 'S';
    static HIDDEN_1UP = 'H';
    static USED = 'U';
    static STAIR = 'X';
    static WALL = 'W';
    static PIPE_TOP_LEFT = '[';
    static PIPE_TOP_RIGHT = ']';
    static PIPE_LEFT = '(';
    static PIPE_RIGHT = ')';
    static SIDE_PIPE_TOP = '{';
    static SIDE_PIPE_BOTTOM = '}';
    static SIDE_PIPE_BODY = '=';
    static COIN = 'o';
    static POLE_TOP = '^';
    static POLE = '|';
    static CASTLE_STOP = 'T';
    /** Lugar que deja un bloque mientras rebota: sólido e invisible. */
    static BUMPING = 'b';

    static SKY = '#5c94fc';
    static GLOW = [1, 1, 1, 2, 3, 2];

    // El decorado del original se repite cada 48 columnas: {columna, fila, sprite}
    static SCENERY_PERIOD = 48;
    static GROUND_ROW = 13;
    static SCENERY = [
        [0, 10, 'colina'], [16, 11, 'colina_chica'],
        [8, 3, 'nube1'], [19, 2, 'nube1'], [27, 3, 'nube3'], [36, 2, 'nube2'],
        [11, 12, 'arbusto3'], [23, 12, 'arbusto1'], [41, 12, 'arbusto2'],
    ];

    map = null;
    underground = false;

    constructor(path, underground) {
        this.underground = underground;
        this.map = loadMap(path);
    }

    getColumns() {
        return this.map[0].length;
    }

    isUnderground() {
        return this.underground;
    }

    /** Bloque que contiene el pixel indicado. */
    atPixel(x, y) {
        return this.at(Math.floor(x / TileManager.SIZE), Math.floor(y / TileManager.SIZE));
    }

    /** Bloque en una columna y fila de pantalla (la fila 2 es la primera del mapa). */
    at(col, row) {
        const mapRow = row - TileManager.TOP / TileManager.SIZE;
        if (mapRow < 0 || mapRow >= this.map.length || col < 0 || col >= this.map[mapRow].length) {
            return TileManager.EMPTY;
        }
        return this.map[mapRow][col];
    }

    set(col, row, tile) {
        const mapRow = row - TileManager.TOP / TileManager.SIZE;
        if (mapRow >= 0 && mapRow < this.map.length && col >= 0 && col < this.map[mapRow].length) {
            this.map[mapRow][col] = tile;
        }
    }

    /** Bloques que reaccionan al golpe desde abajo. */
    static isBumpable(tile) {
        return tile === TileManager.BRICK || tile === TileManager.QUESTION_COIN || tile === TileManager.QUESTION_POWER_UP
            || tile === TileManager.BRICK_COINS || tile === TileManager.BRICK_STAR || tile === TileManager.HIDDEN_1UP;
    }

    static isPole(tile) {
        return tile === TileManager.POLE || tile === TileManager.POLE_TOP;
    }

    /** Bloques que sostienen o frenan a enemigos, ítems y bolas de fuego. */
    static isSolid(tile) {
        return tile !== TileManager.EMPTY && tile !== TileManager.COIN && tile !== TileManager.HIDDEN_1UP && !TileManager.isPole(tile);
    }

    drawBackground(ctx, cameraX, width, height) {
        ctx.fillStyle = this.underground ? '#000000' : TileManager.SKY;
        ctx.fillRect(0, 0, width, height);
        if (this.underground) {
            return;
        }
        for (let base = Math.trunc(cameraX / TileManager.SIZE / TileManager.SCENERY_PERIOD) * TileManager.SCENERY_PERIOD;
                base * TileManager.SIZE < cameraX + width; base += TileManager.SCENERY_PERIOD) {
            for (const item of TileManager.SCENERY) {
                const image = Sprites.get(item[2]);
                const col = base + item[0];
                const y = item[1] * TileManager.SIZE;
                if (this.hasSupport(col, y, image)) {
                    ctx.drawImage(image, col * TileManager.SIZE - cameraX, y);
                }
            }
        }
    }

    /** Colinas y arbustos necesitan piso en todo su ancho; las nubes no. */
    hasSupport(col, y, image) {
        if (y + image.height < TileManager.GROUND_ROW * TileManager.SIZE) {
            return true;
        }
        for (let x = 0; x < image.width; x += TileManager.SIZE) {
            if (this.at(col + x / TileManager.SIZE, TileManager.GROUND_ROW) !== TileManager.GROUND) {
                return false;
            }
        }
        return true;
    }

    draw(ctx, cameraX, width, frame) {
        const first = Math.max(0, Math.trunc(cameraX / TileManager.SIZE) - 1);
        const last = Math.min(this.getColumns() - 1, Math.trunc((cameraX + width) / TileManager.SIZE));
        if (this.underground) {
            this.drawSideWalls(ctx, cameraX, width, frame);
        }
        for (let row = 0; row < this.map.length; row++) {
            for (let col = first; col <= last; col++) {
                if (this.isIsland(col, row)) {
                    this.drawIsland(ctx, col, row, cameraX);
                } else {
                    this.drawTile(ctx, this.map[row][col], col * TileManager.SIZE - cameraX, TileManager.TOP + row * TileManager.SIZE, frame);
                }
            }
        }
    }

    /** Piso al aire libre sin otro piso debajo; la última fila del mapa no cuenta. */
    isIsland(col, row) {
        return !this.underground && row < this.map.length - 1
            && this.map[row][col] === TileManager.GROUND && this.map[row + 1][col] !== TileManager.GROUND;
    }

    drawIsland(ctx, col, row, cameraX) {
        const x = col * TileManager.SIZE - cameraX;
        const left = !this.isIsland(col - 1, row);
        const right = !this.isIsland(col + 1, row);
        const part = left ? 'pastoizq' : right ? 'pastoder' : 'pastocentro';
        ctx.drawImage(Sprites.get(part), x, TileManager.TOP + row * TileManager.SIZE);
        if (left || right) {
            return;
        }
        // Columna de tierra, solo decorado: baja hasta el fondo o hasta el piso de abajo
        for (let below = row + 1; below < this.map.length && this.map[below][col] !== TileManager.GROUND; below++) {
            ctx.drawImage(Sprites.get('tierra'), x, TileManager.TOP + below * TileManager.SIZE);
        }
    }

    /** La sala mide lo que la pantalla original: los costados del 16:9 se completan con pared y piso. */
    drawSideWalls(ctx, cameraX, width, frame) {
        for (let row = 0; row < this.map.length; row++) {
            const tile = this.map[row][0];
            for (let col = Math.floor(cameraX / TileManager.SIZE); col * TileManager.SIZE < cameraX + width; col++) {
                if (col < 0 || col >= this.getColumns()) {
                    this.drawTile(ctx, tile, col * TileManager.SIZE - cameraX, TileManager.TOP + row * TileManager.SIZE, frame);
                }
            }
        }
    }

    drawTile(ctx, tile, x, y, frame) {
        let image;
        switch (tile) {
            case TileManager.GROUND:
                image = Sprites.get(this.underground ? 'piso_sub' : 'piso');
                break;
            case TileManager.BRICK:
            case TileManager.WALL:
            case TileManager.BRICK_COINS:
            case TileManager.BRICK_STAR:
                image = Sprites.get(this.underground ? 'ladrillo_sub' : 'ladrillo');
                break;
            case TileManager.QUESTION_COIN:
            case TileManager.QUESTION_POWER_UP:
                image = Sprites.get('pregunta' + TileManager.glow(frame));
                break;
            case TileManager.COIN:
                image = Sprites.get('moneda' + TileManager.glow(frame));
                break;
            case TileManager.USED:
                image = Sprites.get('usado');
                break;
            case TileManager.STAIR:
                image = Sprites.get('escalera');
                break;
            case TileManager.PIPE_TOP_LEFT:
                image = Sprites.get('cano_boca');
                break;
            case TileManager.PIPE_LEFT:
                image = Sprites.get('cano_cuerpo');
                break;
            case TileManager.SIDE_PIPE_TOP:
                image = Sprites.get('cano_lateral');
                break;
            case TileManager.POLE_TOP:
                image = Sprites.get('mastil');
                break;
            default:
                return;
        }
        ctx.drawImage(image, x, y);
    }

    /** Paso del brillo que comparten los bloques "?" y las monedas. */
    static glow(frame) {
        return TileManager.GLOW[(frame >> 3) % TileManager.GLOW.length];
    }
}
