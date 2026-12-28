package Main;

import tile.TileManager;

import java.awt.Color;
import java.awt.Dimension;
import java.awt.Font;
import java.awt.FontFormatException;
import java.awt.Graphics;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.event.FocusAdapter;
import java.awt.event.FocusEvent;
import java.awt.geom.AffineTransform;
import java.awt.image.BufferedImage;
import java.io.IOException;
import java.io.InputStream;
import javax.swing.JPanel;

/** Ventana del juego: bucle a 60 cuadros, pantallas y marcador. */
public class GamePanel extends JPanel implements Runnable {

    private enum Screen { MENU, LIVES, PLAYING, TIME_UP, GAME_OVER, VICTORY }

    private static final int FPS = 60;
    private static final int MAX_NAME = 8;
    private static final int LIVES_FRAMES = 150;
    private static final int TIME_UP_FRAMES = 120;
    private static final int GAME_OVER_FRAMES = 300;
    private static final int VICTORY_FRAMES = 480;

    public final KeyHandler keyH = new KeyHandler();
    public String playerName = "";

    private final SoundManager soundManager = new SoundManager();
    private final MusicManager musicManager = new MusicManager();
    private final Menu menu;
    private final Font gameFont;
    private final BufferedImage canvas =
        new BufferedImage(Level.WIDTH, Level.HEIGHT, BufferedImage.TYPE_INT_RGB);
    private BufferedImage enlarged;

    // La lógica corre en gameThread y el dibujo en el hilo de Swing: nunca a la vez
    private final Object stateLock = new Object();
    private Thread gameThread;

    private Screen screen = Screen.MENU;
    private int screenFrames;
    private boolean paused;
    private Level level;

    public GamePanel() {
        setBackground(Color.BLACK);
        setDoubleBuffered(true);
        addKeyListener(keyH);
        addFocusListener(new FocusAdapter() {
            @Override
            public void focusLost(FocusEvent e) {
                keyH.releaseAll();
            }
        });
        setFocusable(true);
        gameFont = loadFont();
        menu = new Menu(this);
    }

    private static Font loadFont() {
        try (InputStream stream = GamePanel.class.getResourceAsStream("/res/PressStart2P.ttf")) {
            if (stream == null) {
                throw new IOException("No se encontró la fuente PressStart2P.ttf");
            }
            return Font.createFont(Font.TRUETYPE_FONT, stream).deriveFont(8f);
        } catch (IOException | FontFormatException e) {
            e.printStackTrace();
            return new Font("SansSerif", Font.PLAIN, 8);
        }
    }

    /** Tamaño de ventana con pixeles parejos que entra en el espacio disponible. */
    public Dimension sizeFor(int maxWidth, int maxHeight, double screenScale) {
        int zoom = (int) Math.min(maxWidth * screenScale / Level.WIDTH, maxHeight * screenScale / Level.HEIGHT);
        zoom = Math.max(1, zoom);
        return new Dimension((int) Math.ceil(Level.WIDTH * zoom / screenScale),
            (int) Math.ceil(Level.HEIGHT * zoom / screenScale));
    }

    public void startGameThread() {
        gameThread = new Thread(this);
        gameThread.start();
    }

    @Override
    public void run() {
        long interval = 1000000000L / FPS;
        long next = System.nanoTime();

        while (gameThread != null) {
            next += interval;
            try {
                waitUntil(next);
            } catch (InterruptedException e) {
                return;
            }
            // Después de una demora larga se sigue desde ahora, sin acelerar el juego
            if (System.nanoTime() - next > 5 * interval) {
                next = System.nanoTime();
            }
            update();
            repaint();
        }
    }

    /** Duerme casi todo el tiempo y afina el final, para que los cuadros salgan parejos. */
    private static void waitUntil(long time) throws InterruptedException {
        long left;
        while ((left = time - System.nanoTime()) > 0) {
            if (left > 2000000L) {
                Thread.sleep(1); // Esperas más largas pierden precisión en Windows
            } else {
                Thread.yield();
            }
        }
    }

    public void update() {
        synchronized (stateLock) {
            updateState();
        }
    }

    private void updateState() {
        screenFrames++;
        switch (screen) {
            case MENU:
                if (menu.isChangingName()) {
                    updateNameChange();
                } else {
                    menu.updateMenu();
                }
                break;
            case LIVES:
                if (screenFrames >= LIVES_FRAMES) {
                    show(Screen.PLAYING);
                }
                break;
            case PLAYING:
                updateGame();
                break;
            case TIME_UP:
                if (screenFrames >= TIME_UP_FRAMES) {
                    continueOrEnd();
                }
                break;
            case GAME_OVER:
                if (screenFrames >= GAME_OVER_FRAMES) {
                    showMenu();
                }
                break;
            default:
                if (screenFrames >= VICTORY_FRAMES) {
                    showMenu();
                }
                break;
        }
    }

    private void updateGame() {
        if (keyH.pausePressed) {
            keyH.pausePressed = false;
            paused = !paused;
            if (paused) {
                musicManager.pauseMusic();
                level.silenceTick();
            } else {
                musicManager.resumeMusic();
                keyH.clearTaps();
            }
        }
        if (paused) {
            return;
        }
        level.update(keyH.readInput());
        if (level.getMode() == Level.Mode.DEAD) {
            if (level.getTime() == 0) {
                show(Screen.TIME_UP);
            } else {
                continueOrEnd();
            }
        } else if (level.getMode() == Level.Mode.FINISHED) {
            if (level.hasNextStage()) {
                level.startNextStage();
                show(Screen.LIVES);
            } else {
                show(Screen.VICTORY);
            }
        }
    }

    private void continueOrEnd() {
        if (level.getLives() > 0) {
            level.start();
            show(Screen.LIVES);
        } else {
            soundManager.playSound(SoundManager.GAME_OVER);
            show(Screen.GAME_OVER);
        }
    }

    private void show(Screen next) {
        screen = next;
        screenFrames = 0;
        keyH.pausePressed = false;
        keyH.clearTaps();
    }

    private void showMenu() {
        musicManager.stopMusic();
        soundManager.stopAllSounds();
        keyH.clearPresses();
        show(Screen.MENU);
    }

    public void startNewGame() {
        level = new Level(soundManager, musicManager);
        paused = false;
        show(Screen.LIVES);
    }

    private void updateNameChange() {
        if (keyH.enterPressed) {
            menu.setChangingName(false);
            keyH.enterPressed = false;
        } else if (keyH.lastKeyPressed != '\0') {
            if (keyH.lastKeyPressed == '\b') {
                if (!playerName.isEmpty()) {
                    playerName = playerName.substring(0, playerName.length() - 1);
                }
            } else if (playerName.length() < MAX_NAME) {
                playerName += Character.toUpperCase(keyH.lastKeyPressed);
            }
            keyH.lastKeyPressed = '\0';
        }
    }

    // ----------------------------------------------------------------- dibujo

    @Override
    public void paintComponent(Graphics g) {
        super.paintComponent(g);
        synchronized (stateLock) {
            Graphics2D small = canvas.createGraphics();
            small.setFont(gameFont);
            small.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING, RenderingHints.VALUE_TEXT_ANTIALIAS_OFF);
            drawScreen(small);
            small.dispose();
        }
        drawCanvas((Graphics2D) g);
    }

    /** Agranda la imagen conservando el 16:9; lo que sobra queda negro. */
    private void drawCanvas(Graphics2D g2) {
        double screenScale = g2.getTransform().getScaleX();
        double zoom = Math.min(getWidth() * screenScale / Level.WIDTH, getHeight() * screenScale / Level.HEIGHT);
        int whole = (int) Math.round(zoom);
        if (whole >= 1 && Math.abs(zoom - whole) < 0.01) {
            zoom = whole;
        }
        int steps = Math.max(1, (int) Math.ceil(zoom));
        double scale = zoom / screenScale;
        double x = Math.max(0, Math.floor((getWidth() - Level.WIDTH * scale) / 2));
        double y = Math.max(0, Math.floor((getHeight() - Level.HEIGHT * scale) / 2));
        if (zoom == steps) {
            g2.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_NEAREST_NEIGHBOR);
            g2.drawImage(canvas, new AffineTransform(scale, 0, 0, scale, x, y), null);
            return;
        }
        // Primero a un múltiplo entero y recién después al tamaño justo: así no hay pixeles desparejos
        if (enlarged == null || enlarged.getWidth() != Level.WIDTH * steps) {
            enlarged = new BufferedImage(Level.WIDTH * steps, Level.HEIGHT * steps, BufferedImage.TYPE_INT_RGB);
        }
        Graphics2D big = enlarged.createGraphics();
        big.drawImage(canvas, 0, 0, enlarged.getWidth(), enlarged.getHeight(), null);
        big.dispose();
        g2.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
        g2.drawImage(enlarged, new AffineTransform(scale / steps, 0, 0, scale / steps, x, y), null);
    }

    private void drawScreen(Graphics2D g2) {
        if (screen == Screen.MENU) {
            if (menu.isChangingName()) {
                drawNameChange(g2);
            } else {
                menu.drawMenu(g2);
            }
            return;
        }
        if (screen == Screen.PLAYING) {
            level.draw(g2);
            drawHud(g2);
            if (paused) {
                drawCentered(g2, "PAUSA", 120);
            }
            return;
        }

        g2.setColor(Color.BLACK);
        g2.fillRect(0, 0, Level.WIDTH, Level.HEIGHT);
        drawHud(g2);
        switch (screen) {
            case LIVES:
                drawCentered(g2, "WORLD " + level.getStageName(), 88);
                g2.drawImage(Sprites.get("mario").getSubimage(0, 48, 16, 16), Level.EXTRA + 96, 105, null);
                g2.drawString("×", Level.EXTRA + 120, 120);
                g2.drawString(String.format("%2d", level.getLives()), Level.EXTRA + 136, 120);
                break;
            case TIME_UP:
                drawCentered(g2, "TIME UP", 136);
                break;
            case GAME_OVER:
                drawCentered(g2, "GAME OVER", 136);
                break;
            default:
                drawCentered(g2, "¡VICTORIA!", 88);
                drawCentered(g2, "PUNTAJE " + level.getScore(), 120);
                drawCentered(g2, "MONEDAS " + level.getCoins(), 136);
                drawCentered(g2, "ENEMIGOS " + level.getKills(), 152);
                drawCentered(g2, "VIDAS " + level.getLives(), 168);
                break;
        }
    }

    private void drawHud(Graphics2D g2) {
        g2.setColor(new Color(0xfcfcfc));
        g2.drawString(playerName, 40, 24);
        g2.drawString(String.format("%06d", level.getScore()), 40, 32);
        g2.drawImage(Sprites.get("moneda_hud" + TileManager.glow(level.getFrame())), 144, 24, null);
        g2.drawString(String.format("×%02d", level.getCoins()), 152, 32);
        g2.drawString("WORLD", 248, 24);
        g2.drawString(level.getStageName(), 256, 32);
        g2.drawString("TIME", 355, 24);
        if (screen == Screen.PLAYING) {
            g2.drawString(String.format("%03d", level.getTime()), 363, 32);
        }
    }

    static void drawCentered(Graphics2D g2, String text, int y) {
        g2.setColor(new Color(0xfcfcfc));
        g2.drawString(text, (Level.WIDTH - g2.getFontMetrics().stringWidth(text)) / 2, y);
    }

    private void drawNameChange(Graphics2D g2) {
        g2.setColor(Color.BLACK);
        g2.fillRect(0, 0, Level.WIDTH, Level.HEIGHT);
        drawCentered(g2, "INGRESE SU NOMBRE:", 104);
        drawCentered(g2, playerName.isEmpty() ? "_" : playerName, 128);
    }

    Level getLevel() {
        return level;
    }
}
