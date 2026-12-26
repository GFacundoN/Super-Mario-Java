import { Level } from './level.js';

const SIZE = 8;
const DETAIL = 8;
const COLOR = '#fcfcfc';
const glyphs = new Map();

/**
 * Dibuja una letra sin suavizado, para que quede con los mismos pixeles que el resto.
 * Se hace en grande y se mira el centro de cada pixel: en chico el navegador la deforma.
 */
function renderGlyph(character) {
    const large = createCanvas(SIZE * DETAIL, SIZE * DETAIL * 2);
    const source = large.getContext('2d');
    source.font = `${SIZE * DETAIL}px "Press Start 2P"`;
    source.fillText(character, 0, SIZE * DETAIL);
    const pixels = source.getImageData(0, 0, large.width, large.height).data;

    const glyph = createCanvas(SIZE, SIZE * 2);
    const ctx = glyph.getContext('2d');
    ctx.fillStyle = COLOR;
    for (let y = 0; y < glyph.height; y++) {
        for (let x = 0; x < glyph.width; x++) {
            const center = ((y + 0.5) * large.width + x + 0.5) * DETAIL;
            if (pixels[center * 4 + 3] >= 128) {
                ctx.fillRect(x, y, 1, 1);
            }
        }
    }
    return glyph;
}

function createCanvas(width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
}

/** Escribe con la fuente del juego; "y" es la línea de base. */
export function drawString(ctx, text, x, y) {
    [...text].forEach((character, i) => {
        if (!glyphs.has(character)) {
            glyphs.set(character, renderGlyph(character));
        }
        ctx.drawImage(glyphs.get(character), x + i * SIZE, y - SIZE);
    });
}

export function textWidth(text) {
    return text.length * SIZE;
}

export function drawCentered(ctx, text, y) {
    drawString(ctx, text, Math.trunc((Level.WIDTH - textWidth(text)) / 2), y);
}
