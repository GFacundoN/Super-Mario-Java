package Entity;

import Main.Level;
import Main.SoundManager;
import Main.Sprites;

import java.awt.Graphics2D;

/** Castillo del final, con la bandera que se iza y los fuegos artificiales. */
public class Castle {

    private static final int[] FIREWORK_X = {0x00, 0x30, 0x60, 0x60, 0x00, 0x20};
    private static final int[] FIREWORK_Y = {0x60, 0x40, 0x70, 0x40, 0x60, 0x30};
    private static final int FLAG_TOP = 0x71;
    private static final int FIREWORK_FRAMES = 24;

    private final Level level;
    private final int x;
    private int flagY = 0x90;
    private int fireworks;
    private int firstPosition;
    private int delay;
    private int explosion = -1;
    private int explosionX;
    private int explosionY;

    public Castle(Level level, int col) {
        this.level = level;
        this.x = col * 16;
    }

    /** Si el tiempo termina en 1, 3 o 6 hay esa cantidad de fuegos artificiales. */
    public void prepareFireworks(int time) {
        int digit = time % 10;
        fireworks = digit == 1 || digit == 3 || digit == 6 ? digit : 0;
        firstPosition = digit == 1 ? 5 : digit == 3 ? 3 : 0;
    }

    /** Iza la bandera y lanza los fuegos; devuelve true cuando terminó. */
    public boolean celebrate() {
        if (flagY > FLAG_TOP) {
            flagY--;
            return false;
        }
        if (explosion >= 0 && ++explosion >= FIREWORK_FRAMES) {
            explosion = -1;
            level.play(SoundManager.FIREWORK);
            level.addPoints(500);
        }
        if (delay > 0) {
            delay--;
        } else if (fireworks > 0) {
            fireworks--;
            delay = 0x20;
            explosion = 0;
            explosionX = x + 32 - 48 + FIREWORK_X[firstPosition + fireworks];
            explosionY = FIREWORK_Y[firstPosition + fireworks];
        }
        return fireworks == 0 && explosion < 0 && delay == 0;
    }

    public void drawFlag(Graphics2D g2, int cameraX) {
        if (flagY < 0x90) {
            g2.drawImage(Sprites.get("bandera_castillo"), x + 32 - cameraX, flagY, null);
        }
    }

    public void draw(Graphics2D g2, int cameraX) {
        g2.drawImage(Sprites.get("castillo"), x - cameraX, 128, null);
    }

    public void drawFireworks(Graphics2D g2, int cameraX) {
        if (explosion >= 0) {
            g2.drawImage(Sprites.get("explosion" + (explosion / 8 + 1)), explosionX - 4 - cameraX, explosionY - 3, null);
        }
    }
}
