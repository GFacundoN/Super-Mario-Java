package Entity;

import Main.Level;

/** Rebote de un bloque golpeado; al terminar queda el bloque final en el mapa. */
public class BlockBump {

    public final int col;
    public final int row;
    public final char tile;
    private int posY;
    private int speedY = -2 << 8;
    private boolean finished;

    public BlockBump(int col, int row, char tile) {
        this.col = col;
        this.row = row;
        this.tile = tile;
        this.posY = row * 16 << 8;
    }

    public void update() {
        posY += speedY;
        speedY = Level.applyGravity(speedY, 0x50, 8);
        finished = (getY() & 15) < 5;
    }

    public int getY() {
        return posY >> 8;
    }

    public boolean isFinished() {
        return finished;
    }
}
