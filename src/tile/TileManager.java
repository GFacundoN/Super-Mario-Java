package tile;

import Main.Sprites;

import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.util.ArrayList;
import java.util.List;

/**
 * Mapa de bloques de 16x16. La primera fila del archivo está a 32 px del borde
 * superior, debajo del marcador.
 */
public class TileManager {

    public static final int SIZE = 16;
    public static final int TOP = 32;

    public static final char EMPTY = '.';
    public static final char GROUND = '#';
    public static final char BRICK = 'B';
    public static final char QUESTION_COIN = '?';
    public static final char QUESTION_POWER_UP = 'M';
    public static final char BRICK_COINS = 'C';
    public static final char BRICK_STAR = 'S';
    public static final char HIDDEN_1UP = 'H';
    public static final char USED = 'U';
    public static final char STAIR = 'X';
    public static final char WALL = 'W';
    public static final char PIPE_TOP_LEFT = '[';
    public static final char PIPE_TOP_RIGHT = ']';
    public static final char PIPE_LEFT = '(';
    public static final char PIPE_RIGHT = ')';
    public static final char SIDE_PIPE_TOP = '{';
    public static final char SIDE_PIPE_BOTTOM = '}';
    public static final char SIDE_PIPE_BODY = '=';
    public static final char COIN = 'o';
    public static final char POLE_TOP = '^';
    public static final char POLE = '|';
    public static final char CASTLE_STOP = 'T';
    /** Lugar que deja un bloque mientras rebota: sólido e invisible. */
    public static final char BUMPING = 'b';

    private static final Color SKY = new Color(0x5c94fc);
    private static final int[] GLOW = {1, 1, 1, 2, 3, 2};

    // El decorado del original se repite cada 48 columnas: {columna, fila, sprite}
    private static final int SCENERY_PERIOD = 48;
    private static final int GROUND_ROW = 13;
    private static final Object[][] SCENERY = {
        {0, 10, "colina"}, {16, 11, "colina_chica"},
        {8, 3, "nube1"}, {19, 2, "nube1"}, {27, 3, "nube3"}, {36, 2, "nube2"},
        {11, 12, "arbusto3"}, {23, 12, "arbusto1"}, {41, 12, "arbusto2"},
    };

    private final char[][] map;
    private final boolean underground;

    public TileManager(String path, boolean underground) {
        this.underground = underground;
        this.map = load(path);
    }

    private static char[][] load(String path) {
        List<char[]> rows = new ArrayList<>();
        try (InputStream stream = TileManager.class.getResourceAsStream(path)) {
            if (stream == null) {
                throw new IOException("No se encontró el mapa " + path);
            }
            BufferedReader reader = new BufferedReader(new InputStreamReader(stream, "UTF-8"));
            String line;
            while ((line = reader.readLine()) != null) {
                if (!line.isEmpty()) {
                    rows.add(line.toCharArray());
                }
            }
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
        return rows.toArray(new char[0][]);
    }

    public int getColumns() {
        return map[0].length;
    }

    public boolean isUnderground() {
        return underground;
    }

    /** Bloque que contiene el pixel indicado. */
    public char atPixel(int x, int y) {
        return at(Math.floorDiv(x, SIZE), Math.floorDiv(y, SIZE));
    }

    /** Bloque en una columna y fila de pantalla (la fila 2 es la primera del mapa). */
    public char at(int col, int row) {
        int mapRow = row - TOP / SIZE;
        if (mapRow < 0 || mapRow >= map.length || col < 0 || col >= map[mapRow].length) {
            return EMPTY;
        }
        return map[mapRow][col];
    }

    public void set(int col, int row, char tile) {
        int mapRow = row - TOP / SIZE;
        if (mapRow >= 0 && mapRow < map.length && col >= 0 && col < map[mapRow].length) {
            map[mapRow][col] = tile;
        }
    }

    /** Bloques que reaccionan al golpe desde abajo. */
    public static boolean isBumpable(char tile) {
        return tile == BRICK || tile == QUESTION_COIN || tile == QUESTION_POWER_UP
            || tile == BRICK_COINS || tile == BRICK_STAR || tile == HIDDEN_1UP;
    }

    public static boolean isPole(char tile) {
        return tile == POLE || tile == POLE_TOP;
    }

    /** Bloques que sostienen o frenan a enemigos, ítems y bolas de fuego. */
    public static boolean isSolid(char tile) {
        return tile != EMPTY && tile != COIN && tile != HIDDEN_1UP && !isPole(tile);
    }

    public void drawBackground(Graphics2D g2, int cameraX, int width, int height) {
        g2.setColor(underground ? Color.BLACK : SKY);
        g2.fillRect(0, 0, width, height);
        if (underground) {
            return;
        }
        for (int base = cameraX / SIZE / SCENERY_PERIOD * SCENERY_PERIOD;
                base * SIZE < cameraX + width; base += SCENERY_PERIOD) {
            for (Object[] item : SCENERY) {
                BufferedImage image = Sprites.get((String) item[2]);
                int col = base + (Integer) item[0];
                int y = (Integer) item[1] * SIZE;
                if (hasSupport(col, y, image)) {
                    g2.drawImage(image, col * SIZE - cameraX, y, null);
                }
            }
        }
    }

    private boolean hasSupport(int col, int y, BufferedImage image) {
        if (y + image.getHeight() < GROUND_ROW * SIZE) {
            return true;
        }
        for (int x = 0; x < image.getWidth(); x += SIZE) {
            if (at(col + x / SIZE, GROUND_ROW) != GROUND) {
                return false;
            }
        }
        return true;
    }

    public void draw(Graphics2D g2, int cameraX, int width, int frame) {
        int first = Math.max(0, cameraX / SIZE - 1);
        int last = Math.min(getColumns() - 1, (cameraX + width) / SIZE);
        if (underground) {
            drawSideWalls(g2, cameraX, width, frame);
        }
        for (int row = 0; row < map.length; row++) {
            for (int col = first; col <= last; col++) {
                if (isIsland(col, row)) {
                    drawIsland(g2, col, row, cameraX);
                } else {
                    drawTile(g2, map[row][col], col * SIZE - cameraX, TOP + row * SIZE, frame);
                }
            }
        }
    }

    private boolean isIsland(int col, int row) {
        return !underground && col >= 0 && col < getColumns() && row < map.length - 1
            && map[row][col] == GROUND && map[row + 1][col] != GROUND;
    }

    private void drawIsland(Graphics2D g2, int col, int row, int cameraX) {
        int x = col * SIZE - cameraX;
        boolean left = !isIsland(col - 1, row);
        boolean right = !isIsland(col + 1, row);
        String part = left ? "pastoizq" : right ? "pastoder" : "pastocentro";
        g2.drawImage(Sprites.get(part), x, TOP + row * SIZE, null);
        if (left || right) {
            return;
        }
        for (int below = row + 1; below < map.length && map[below][col] != GROUND; below++) {
            g2.drawImage(Sprites.get("tierra"), x, TOP + below * SIZE, null);
        }
    }

    /** La sala mide lo que la pantalla original: los costados del 16:9 se completan con pared y piso. */
    private void drawSideWalls(Graphics2D g2, int cameraX, int width, int frame) {
        for (int row = 0; row < map.length; row++) {
            char tile = map[row][0];
            for (int col = Math.floorDiv(cameraX, SIZE); col * SIZE < cameraX + width; col++) {
                if (col < 0 || col >= getColumns()) {
                    drawTile(g2, tile, col * SIZE - cameraX, TOP + row * SIZE, frame);
                }
            }
        }
    }

    public void drawTile(Graphics2D g2, char tile, int x, int y, int frame) {
        BufferedImage image;
        switch (tile) {
            case GROUND:
                image = Sprites.get(underground ? "piso_sub" : "piso");
                break;
            case BRICK:
            case WALL:
            case BRICK_COINS:
            case BRICK_STAR:
                image = Sprites.get(underground ? "ladrillo_sub" : "ladrillo");
                break;
            case QUESTION_COIN:
            case QUESTION_POWER_UP:
                image = Sprites.get("pregunta" + glow(frame));
                break;
            case COIN:
                image = Sprites.get("moneda" + glow(frame));
                break;
            case USED:
                image = Sprites.get("usado");
                break;
            case STAIR:
                image = Sprites.get("escalera");
                break;
            case PIPE_TOP_LEFT:
                image = Sprites.get("cano_boca");
                break;
            case PIPE_LEFT:
                image = Sprites.get("cano_cuerpo");
                break;
            case SIDE_PIPE_TOP:
                image = Sprites.get("cano_lateral");
                break;
            case POLE_TOP:
                image = Sprites.get("mastil");
                break;
            default:
                return;
        }
        g2.drawImage(image, x, y, null);
    }

    /** Paso del brillo que comparten los bloques "?" y las monedas. */
    public static int glow(int frame) {
        return GLOW[frame / 8 % GLOW.length];
    }
}
