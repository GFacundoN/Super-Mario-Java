package Entity;

import java.awt.Color;
import java.awt.Graphics2D;

/** Puntos que suben por la pantalla después de una acción. */
public class FloatingScore {

    /** Escala de premios al encadenar enemigos; el último es una vida. */
    public static final String[] LABELS = {
        "", "100", "200", "400", "500", "800", "1000", "2000", "4000", "5000", "8000", "1UP"
    };

    // Dígitos de 3x5 px: cada número guarda las cinco filas en binario
    private static final String CHARS = "0123456789UP";
    private static final int[][] GLYPHS = {
        {7, 5, 5, 5, 7}, {2, 6, 2, 2, 7}, {7, 1, 7, 4, 7}, {7, 1, 3, 1, 7}, {5, 5, 7, 1, 1}, {7, 4, 7, 1, 7},
        {7, 4, 7, 5, 7}, {7, 1, 1, 1, 1}, {7, 5, 7, 5, 7}, {7, 5, 7, 1, 7}, {5, 5, 5, 5, 7}, {7, 5, 7, 4, 4}
    };

    private final int screenX;
    private int y;
    private int timer = 0x30;
    private final String label;

    public FloatingScore(int index, int screenX, int y) {
        this.label = LABELS[index];
        this.screenX = screenX;
        this.y = y;
    }

    public void update() {
        timer--;
        if (y >= 0x18) {
            y--;
        }
    }

    public boolean isFinished() {
        return timer <= 0;
    }

    public void draw(Graphics2D g2) {
        drawText(g2, label, screenX, y - 7);
    }

    public static void drawText(Graphics2D g2, String text, int x, int y) {
        g2.setColor(new Color(0xfcfcfc));
        for (int i = 0; i < text.length(); i++) {
            int[] glyph = GLYPHS[CHARS.indexOf(text.charAt(i))];
            for (int row = 0; row < 5; row++) {
                for (int col = 0; col < 3; col++) {
                    if ((glyph[row] >> (2 - col) & 1) == 1) {
                        g2.fillRect(x + i * 4 + col, y + row, 1, 1);
                    }
                }
            }
        }
    }
}
