package Entity;

import Main.Level;
import Main.SoundManager;
import Main.Sprites;
import tile.TileManager;

import java.awt.Graphics2D;
import java.awt.Rectangle;

public class Fireball {

    private final Level level;
    private int x;
    private int posY;
    private final int speedX;
    private int speedY = 4 << 8;
    private boolean bouncing;
    private int explosion = -1;
    private boolean removed;

    public Fireball(Level level, int x, int y, boolean toRight) {
        this.level = level;
        this.x = x;
        this.posY = y << 8;
        this.speedX = toRight ? 4 : -4;
    }

    public boolean isRemoved() {
        return removed;
    }

    public boolean isExploding() {
        return explosion >= 0;
    }

    private int getY() {
        return posY >> 8;
    }

    public void update() {
        if (isExploding()) {
            explosion++;
            removed = explosion >= 6;
            return;
        }
        posY += speedY;
        speedY = Level.applyGravity(speedY, 0x50, 3);
        x += speedX;
        checkBlocks();
        int screenX = x - level.getCameraX();
        if (screenX < 0 || screenX > Level.WIDTH - 8 || getY() >= Level.HEIGHT) {
            removed = true;
        } else if (!isExploding() && (level.getFrame() & 1) == 0) {
            checkEnemies();
        }
    }

    private void checkBlocks() {
        if (getY() < 0x18 || !TileManager.isSolid(level.getTiles().atPixel(x + 4, getY() + 8))) {
            bouncing = false;
        } else if (speedY < 0 || bouncing) {
            explosion = 0;
            level.play(SoundManager.BUMP);
        } else {
            speedY = (-3 << 8) | (speedY & 0xff);
            bouncing = true;
            posY = (getY() & ~7) << 8;
        }
    }

    private void checkEnemies() {
        Rectangle bounds = new Rectangle(x, getY(), 9, 9);
        for (Enemy enemy : level.getEnemies()) {
            boolean flatGoomba = enemy.type == Enemy.Type.GOOMBA && enemy.isStomped();
            if (!enemy.isRemoved() && !enemy.isDefeated() && !flatGoomba && bounds.intersects(enemy.getBounds())) {
                enemy.defeatWithPoints();
                explosion = 0;
                return;
            }
        }
    }

    public void draw(Graphics2D g2, int cameraX) {
        int screenX = x - cameraX;
        if (isExploding()) {
            g2.drawImage(Sprites.get("explosion" + (Math.min(explosion, 5) / 2 + 1)), screenX - 4, getY() - 3, null);
        } else {
            int turn = level.getFrame() >> 2 & 3;
            Sprites.draw(g2, Sprites.get("bola"), screenX, getY() + 1, turn >= 2, turn == 1 || turn == 2);
        }
    }
}
