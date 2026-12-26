/** Puntos que suben por la pantalla después de una acción. */
export class FloatingScore {
    /** Escala de premios al encadenar enemigos; el último es una vida. */
    static LABELS = [
        '', '100', '200', '400', '500', '800', '1000', '2000', '4000', '5000', '8000', '1UP'
    ];

    // Dígitos de 3x5 px: cada número guarda las cinco filas en binario
    static CHARS = '0123456789UP';
    static GLYPHS = [
        [7, 5, 5, 5, 7], [2, 6, 2, 2, 7], [7, 1, 7, 4, 7], [7, 1, 3, 1, 7], [5, 5, 7, 1, 1], [7, 4, 7, 1, 7],
        [7, 4, 7, 5, 7], [7, 1, 1, 1, 1], [7, 5, 7, 5, 7], [7, 5, 7, 1, 7], [5, 5, 5, 5, 7], [7, 5, 7, 4, 4]
    ];

    screenX = 0;
    y = 0;
    timer = 0x30;
    label = null;

    constructor(index, screenX, y) {
        this.label = FloatingScore.LABELS[index];
        this.screenX = screenX;
        this.y = y;
    }

    update() {
        this.timer--;
        if (this.y >= 0x18) {
            this.y--;
        }
    }

    isFinished() {
        return this.timer <= 0;
    }

    draw(ctx) {
        FloatingScore.drawText(ctx, this.label, this.screenX, this.y - 7);
    }

    static drawText(ctx, text, x, y) {
        ctx.fillStyle = '#fcfcfc';
        for (let i = 0; i < text.length; i++) {
            const glyph = FloatingScore.GLYPHS[FloatingScore.CHARS.indexOf(text[i])];
            for (let row = 0; row < 5; row++) {
                for (let col = 0; col < 3; col++) {
                    if ((glyph[row] >> (2 - col) & 1) === 1) {
                        ctx.fillRect(x + i * 4 + col, y + row, 1, 1);
                    }
                }
            }
        }
    }
}
