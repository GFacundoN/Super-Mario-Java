package Entity;

import Main.Level;
import Main.Sprites;

import java.awt.Graphics2D;

/** Moneda que salta de un bloque y se convierte en el cartel de 200 puntos. */
public class CoinAnimation {

    private final int x;
    private int posY;
    private int speedY = -5 << 8;
    private int scoreFrames;

    public CoinAnimation(int blockX, int blockY) {
        this.x = blockX + 5;
        this.posY = (blockY - 16) << 8;
    }

    public void update(int frame) {
        if (scoreFrames > 0) {
            scoreFrames++;
            if ((frame & 1) == 0) {
                posY -= 1 << 8;
            }
            return;
        }
        posY += speedY;
        speedY = Level.applyGravity(speedY, 0x50, 6);
        if (speedY >> 8 >= 5) {
            scoreFrames = 1;
        }
    }

    public boolean isFinished() {
        return scoreFrames >= 0x2f;
    }

    public void draw(Graphics2D g2, int cameraX, int frame) {
        if (scoreFrames > 0) {
            FloatingScore.drawText(g2, "200", x - cameraX, posY >> 8);
        } else {
            g2.drawImage(Sprites.get("moneda_salto" + ((frame >> 1 & 3) + 1)), x - cameraX, posY >> 8, null);
        }
    }
}
