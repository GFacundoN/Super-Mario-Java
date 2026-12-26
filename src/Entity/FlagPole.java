package Entity;

import Main.Sprites;

import java.awt.Graphics2D;

/** Bandera de la meta: baja junto con Mario y muestra el puntaje según la altura. */
public class FlagPole {

    private static final int[] HEIGHTS = {0x18, 0x22, 0x50, 0x68, 0x90};
    private static final int[] SCORES = {5000, 2000, 800, 400, 100};

    private final int x;
    private int posY = 0x30 << 8;
    private int scoreY = 0xb0 << 8;
    private int score;

    public FlagPole(int col) {
        this.x = col * 16;
    }

    public void touch(int playerY) {
        int i = HEIGHTS.length - 1;
        while (i > 0 && playerY < HEIGHTS[i]) {
            i--;
        }
        score = SCORES[i];
    }

    /** Baja un paso; devuelve true cuando terminó. */
    public boolean slide(int playerY) {
        if (posY >> 8 >= 0xaa || playerY >= 0xa2) {
            return true;
        }
        posY += 0x1ff;
        scoreY -= 0x1ff;
        return false;
    }

    public int getScore() {
        return score;
    }

    public void draw(Graphics2D g2, int cameraX) {
        g2.drawImage(Sprites.get("bandera"), x - 8 - cameraX, (posY >> 8) + 1, null);
        if (score > 0) {
            FloatingScore.drawText(g2, String.valueOf(score), x + 12 - cameraX, scoreY >> 8);
        }
    }
}
