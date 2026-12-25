package Main;

import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;
import javax.imageio.ImageIO;

/** Carga los sprites una sola vez y permite pedirlos con otros colores, como las paletas de la NES. */
public final class Sprites {

    // Colores de la paleta de sprites, en el orden en que los usa cada figura
    public static final int[] PALETTE_GREEN = {0x00a800, 0xfcfcfc, 0xfc9838};
    public static final int[] PALETTE_RED = {0xd82800, 0xfcfcfc, 0xfc9838};
    public static final int[] PALETTE_DARK = {0x000000, 0xfcbcb0, 0xc84c0c};
    public static final int[] PALETTE_MARIO = {0xd82800, 0xfc9838, 0x887000};
    public static final int[] PALETTE_FIRE = {0xfcd8a8, 0xfc9838, 0xd82800};

    private static final Map<String, BufferedImage> CACHE = new HashMap<>();

    private Sprites() {
    }

    public static synchronized BufferedImage get(String name) {
        BufferedImage image = CACHE.get(name);
        if (image == null) {
            image = load("/res/nivel/" + name + ".png");
            CACHE.put(name, image);
        }
        return image;
    }

    /** Devuelve el sprite cambiando cada color de "from" por el de la misma posición en "to". */
    public static synchronized BufferedImage get(String name, int[] from, int[] to) {
        String key = name + "/" + from[0] + "/" + to[0] + "/" + to[2];
        BufferedImage image = CACHE.get(key);
        if (image == null) {
            image = recolor(get(name), from, to);
            CACHE.put(key, image);
        }
        return image;
    }

    /** Colores que rotan cuadro a cuadro en la estrella, la flor y Mario invencible. */
    public static int[] cyclingPalette(int step, int[] base) {
        switch (step & 3) {
            case 1: return PALETTE_GREEN;
            case 2: return PALETTE_RED;
            case 3: return PALETTE_DARK;
            default: return base;
        }
    }

    public static void draw(Graphics2D g2, BufferedImage image, int x, int y, boolean flipX, boolean flipY) {
        int w = image.getWidth();
        int h = image.getHeight();
        g2.drawImage(image, flipX ? x + w : x, flipY ? y + h : y, flipX ? -w : w, flipY ? -h : h, null);
    }

    private static BufferedImage recolor(BufferedImage source, int[] from, int[] to) {
        BufferedImage result = new BufferedImage(source.getWidth(), source.getHeight(), BufferedImage.TYPE_INT_ARGB);
        for (int y = 0; y < source.getHeight(); y++) {
            for (int x = 0; x < source.getWidth(); x++) {
                int pixel = source.getRGB(x, y);
                for (int i = 0; i < from.length; i++) {
                    if (pixel == (0xff000000 | from[i])) {
                        pixel = 0xff000000 | to[i];
                        break;
                    }
                }
                result.setRGB(x, y, pixel);
            }
        }
        return result;
    }

    private static BufferedImage load(String path) {
        try (InputStream stream = Sprites.class.getResourceAsStream(path)) {
            if (stream == null) {
                throw new IOException("No se encontró la imagen " + path);
            }
            return ImageIO.read(stream);
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
    }
}
