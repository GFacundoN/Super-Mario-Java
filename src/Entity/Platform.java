package Entity;

import java.awt.Color;
import java.awt.Graphics2D;

/** Plataforma que sube y baja sobre un pozo y lleva a Mario encima. */
public class Platform {

    private static final int WIDTH = 48;
    private static final int HEIGHT = 8;
    private static final int TOP = 56;
    private static final int BOTTOM = 200;
    private static final int LANDING = 7;

    private final int x;
    private int y;
    private int direction;

    public Platform(int x, boolean rising) {
        this.x = x;
        this.y = rising ? BOTTOM : TOP;
        this.direction = rising ? -1 : 1;
    }

    public int getY() {
        return y;
    }

    public void update() {
        y += direction;
        if (y <= TOP || y >= BOTTOM) {
            direction = -direction;
        }
    }

    public boolean holds(int feetLeft, int feetRight, int feetY) {
        return feetRight >= x && feetLeft < x + WIDTH && feetY >= y - 2 && feetY <= y + LANDING;
    }

    public void draw(Graphics2D g2, int cameraX) {
        int left = x - cameraX;
        g2.setColor(new Color(0xc84c0c));
        g2.fillRect(left, y, WIDTH, HEIGHT);
        g2.setColor(new Color(0xfcbcb0));
        g2.fillRect(left, y, WIDTH, 2);
        g2.setColor(Color.BLACK);
        for (int i = 3; i < WIDTH; i += 8) {
            g2.fillRect(left + i, y + 4, 2, 2);
        }
    }
}
