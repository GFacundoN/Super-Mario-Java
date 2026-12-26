import { getImage } from './resources.js';

const cache = new Map();

/** Sprites con otros colores, como las paletas de la NES. */
export class Sprites {
    // Colores de la paleta de sprites, en el orden en que los usa cada figura
    static PALETTE_GREEN = [0x00a800, 0xfcfcfc, 0xfc9838];
    static PALETTE_RED = [0xd82800, 0xfcfcfc, 0xfc9838];
    static PALETTE_DARK = [0x000000, 0xfcbcb0, 0xc84c0c];
    static PALETTE_MARIO = [0xd82800, 0xfc9838, 0x887000];
    static PALETTE_FIRE = [0xfcd8a8, 0xfc9838, 0xd82800];

    /** Devuelve el sprite, cambiando cada color de "from" por el de la misma posición en "to". */
    static get(name, from, to) {
        if (from === undefined || from === to) {
            return getImage(name);
        }
        const key = `${name}/${from}/${to}`;
        let image = cache.get(key);
        if (image === undefined) {
            image = recolor(getImage(name), from, to);
            cache.set(key, image);
        }
        return image;
    }

    /** Colores que rotan cuadro a cuadro en la estrella, la flor y Mario invencible. */
    static cyclingPalette(step, base) {
        return [base, Sprites.PALETTE_GREEN, Sprites.PALETTE_RED, Sprites.PALETTE_DARK][step & 3];
    }

    static draw(ctx, image, x, y, flipX, flipY) {
        Sprites.drawPart(ctx, image, 0, 0, image.width, image.height, x, y, flipX, flipY);
    }

    static drawPart(ctx, image, sourceX, sourceY, width, height, x, y, flipX = false, flipY = false) {
        ctx.save();
        ctx.translate(flipX ? x + width : x, flipY ? y + height : y);
        ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1);
        ctx.drawImage(image, sourceX, sourceY, width, height, 0, 0, width, height);
        ctx.restore();
    }
}

function recolor(source, from, to) {
    const canvas = document.createElement('canvas');
    canvas.width = source.width;
    canvas.height = source.height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(source, 0, 0);
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = pixels.data;
    for (let i = 0; i < data.length; i += 4) {
        const index = from.indexOf(data[i] << 16 | data[i + 1] << 8 | data[i + 2]);
        if (data[i + 3] === 255 && index >= 0) {
            data[i] = to[index] >> 16;
            data[i + 1] = to[index] >> 8 & 0xff;
            data[i + 2] = to[index] & 0xff;
        }
    }
    ctx.putImageData(pixels, 0, 0);
    return canvas;
}
