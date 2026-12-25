package Entity;

import Main.Level;
import Main.Sprites;

import java.awt.Graphics2D;

/** Uno de los cuatro pedazos de un ladrillo roto. */
public class BrickParticle {

    private int x;
    private int posY;
    private final int speedX;
    private int speedY;

    public BrickParticle(int x, int y, int speedX, int speedY) {
        this.x = x;
        this.posY = y << 8;
        this.speedX = speedX;
        this.speedY = speedY << 8;
    }

    public void update() {
        x += speedX;
        posY += speedY;
        speedY = Level.applyGravity(speedY, 0x50, 8);
    }

    public boolean isFinished() {
        return posY >> 8 >= Level.HEIGHT;
    }

    public void draw(Graphics2D g2, int cameraX, int frame) {
        int turn = frame >> 2 & 3;
        Sprites.draw(g2, Sprites.get("pedazo"), x - cameraX, posY >> 8, turn >= 2, turn == 1 || turn == 2);
    }
}
