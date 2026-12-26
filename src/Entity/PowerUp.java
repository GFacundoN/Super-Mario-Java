package Entity;

import Main.Level;
import Main.Sprites;
import tile.TileManager;

import java.awt.Graphics2D;
import java.awt.Rectangle;
import java.awt.image.BufferedImage;

/** Hongo, flor de fuego, estrella o vida que sale de un bloque. */
public class PowerUp {

    public enum Type { MUSHROOM, FIRE_FLOWER, STAR, ONE_UP }

    private static final int RISE_STEPS = 17;
    /** Los primeros pasos quedan ocultos mientras el bloque rebota. */
    private static final int HIDDEN_STEPS = 5;

    private final Level level;
    public final Type type;
    private int posX;
    private int posY;
    private int speedX = 0x10;
    private int speedY;
    private int risen;
    private final int blockTop;
    private boolean falling;
    private boolean removed;

    public PowerUp(Level level, Type type, int blockX, int blockY) {
        this.level = level;
        this.type = type;
        this.posX = blockX << 4;
        this.posY = (blockY - 8) << 8;
        this.blockTop = blockY;
    }

    public int getX() {
        return posX >> 4;
    }

    public int getY() {
        return posY >> 8;
    }

    public boolean isRising() {
        return risen < RISE_STEPS;
    }

    public boolean isRemoved() {
        return removed;
    }

    public Rectangle getBounds() {
        return new Rectangle(getX() + 2, getY() + 9, 13, 13);
    }

    public void update() {
        if (isRising()) {
            if ((level.getFrame() & 3) == 0) {
                posY -= 1 << 8;
                risen++;
            }
            if (risen < HIDDEN_STEPS) {
                return;
            }
        } else if (!level.isFrozen()) {
            if (type == Type.STAR) {
                bounceAlong();
            } else if (type != Type.FIRE_FLOWER) {
                if (falling) {
                    fall(0x3d);
                }
                posX += speedX;
                checkBlocks();
            }
        }

        Player player = level.getPlayer();
        if ((level.getFrame() & 1) == 0 && level.getMode() == Level.Mode.PLAYING
                && player.getY() >= 0 && player.getY() < 0xe0
                && getBounds().intersects(player.getBounds())) {
            removed = true;
            level.collect(this);
        }
        int cameraX = level.getCameraX();
        if (getX() < cameraX - 72 || getX() > cameraX + Level.WIDTH + 72 || getY() >= 256) {
            removed = true;
        }
    }

    private void fall(int gravity) {
        posY += speedY;
        speedY = Level.applyGravity(speedY, gravity, 3);
    }

    private void bounceAlong() {
        fall(0x1c);
        posX += speedX;
        if ((speedY >> 8) >= 1 && getY() < 194 && TileManager.isSolid(tileBelow())) {
            snapToGround();
            speedY = -3 << 8;
        }
        checkSides();
    }

    private void checkBlocks() {
        if (getY() < 6 || getY() >= 194) {
            return;
        }
        char below = tileBelow();
        if (below == TileManager.BUMPING) {
            // Un golpe al bloque de abajo lo hace saltar
            level.getTiles().set((getX() + 8) >> 4, (getY() + 24) >> 4, TileManager.EMPTY);
            posY -= 2 << 8;
            speedY = -3 << 8;
            speedX = getX() >= level.getPlayer().getX() ? 0x10 : -0x10;
            falling = true;
            return;
        }
        int offset = (getY() & 15) - 8;
        if (TileManager.isSolid(below) && offset >= 0 && offset < 5) {
            if (falling) {
                snapToGround();
                falling = false;
            }
        } else {
            falling = true;
        }
        checkSides();
    }

    private char tileBelow() {
        return level.getTiles().atPixel(getX() + 8, getY() + 24);
    }

    private void snapToGround() {
        posY = ((getY() & ~15) | 8) << 8;
        speedY = 0;
    }

    private void checkSides() {
        if (getY() < 0x20) {
            return;
        }
        if (TileManager.isSolid(level.getTiles().atPixel(getX() + (speedX > 0 ? 16 : 0), getY() + 20))) {
            speedX = -speedX;
        }
    }

    public void draw(Graphics2D g2, int cameraX) {
        if (!isRising()) {
            drawSprite(g2, cameraX);
        } else if (risen >= HIDDEN_STEPS) {
            // Mientras sale sólo se ve lo que asoma por encima del bloque
            Graphics2D above = (Graphics2D) g2.create();
            above.clipRect(0, 0, Level.WIDTH, blockTop);
            drawSprite(above, cameraX);
            above.dispose();
        }
    }

    private void drawSprite(Graphics2D g2, int cameraX) {
        int[] base = Sprites.PALETTE_GREEN;
        int[] cycle = Sprites.cyclingPalette(level.getFrame() >> 1, Sprites.PALETTE_MARIO);
        int x = getX() - cameraX;
        int y = getY() + 9;
        switch (type) {
            case MUSHROOM:
                g2.drawImage(Sprites.get("hongo"), x, y, null);
                break;
            case ONE_UP:
                g2.drawImage(Sprites.get("vida"), x, y, null);
                break;
            case STAR:
                g2.drawImage(Sprites.get("estrella", Sprites.PALETTE_RED, cycle), x, y, null);
                break;
            default:
                // Sólo cambia de color la flor, no el tallo
                BufferedImage top = Sprites.get("flor", base, cycle).getSubimage(0, 0, 16, 8);
                g2.drawImage(Sprites.get("flor"), x, y, null);
                g2.drawImage(top, x, y, null);
                break;
        }
    }
}
