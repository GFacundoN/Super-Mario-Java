package Main;

import tile.TileManager;

import java.awt.Color;
import java.awt.Dimension;
import java.awt.Font;
import java.awt.FontFormatException;
import java.awt.Graphics;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.IOException;
import java.io.InputStream;
import javax.swing.JPanel;

/** Ventana del juego: bucle a 60 cuadros, pantallas y marcador. */
public class GamePanel extends JPanel implements Runnable {

    private enum Screen { MENU, LIVES, PLAYING, TIME_UP, GAME_OVER, VICTORY }

    private static final int SCALE = 3;
    private static final int FPS = 60;
    private static final int MAX_NAME = 8;
    private static final int LIVES_FRAMES = 150;
    private static final int TIME_UP_FRAMES = 120;
    private static final int GAME_OVER_FRAMES = 300;
    private static final int VICTORY_FRAMES = 480;

    public final int screenWidth = Level.WIDTH * SCALE;
    public final int screenHeight = Level.HEIGHT * SCALE;

    public final KeyHandler keyH = new KeyHandler();
    public String playerName = "";

    private final SoundManager soundManager = new SoundManager();
    private final MusicManager musicManager = new MusicManager();
    private final Menu menu;
    private final Font gameFont;
    private final BufferedImage canvas =
        new BufferedImage(Level.WIDTH, Level.HEIGHT, BufferedImage.TYPE_INT_RGB);

    // La lógica corre en gameThread y el dibujo en el hilo de Swing: nunca a la vez
    private final Object stateLock = new Object();
    private Thread gameThread;

    private Screen screen = Screen.MENU;
    private int screenFrames;
    private boolean paused;
    private Level level;

    public GamePanel() {
        setPreferredSize(new Dimension(screenWidth, screenHeight));
        setBackground(Color.BLACK);
        setDoubleBuffered(true);
        addKeyListener(keyH);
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

    public void startGameThread() {
        gameThread = new Thread(this);
        gameThread.start();
    }

    @Override
    public void run() {
        double drawInterval = 1000000000.0 / FPS;
        double delta = 0;
        long lastTime = System.nanoTime();

        while (gameThread != null) {
            long currentTime = System.nanoTime();
            // Tope para no acelerar el juego después de una demora
            delta = Math.min(delta + (currentTime - lastTime) / drawInterval, 5);
            lastTime = currentTime;

            if (delta >= 1) {
                update();
                repaint();
                delta--;
            } else {
                try {
                    Thread.sleep(1);
                } catch (InterruptedException e) {
                    return;
                }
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
            } else {
                musicManager.resumeMusic();
            }
        }
        if (paused) {
            return;
        }
        level.update(new Input(keyH.leftPressed, keyH.rightPressed, keyH.upArrowPressed, keyH.downPressed,
            keyH.upPressed, keyH.shiftPressed || keyH.xPressed));
        if (level.getMode() == Level.Mode.DEAD) {
            if (level.getTime() == 0) {
                show(Screen.TIME_UP);
            } else {
                continueOrEnd();
            }
        } else if (level.getMode() == Level.Mode.FINISHED) {
            show(Screen.VICTORY);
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
            Graphics2D g2 = (Graphics2D) g;
            if (screen == Screen.MENU) {
                if (menu.isChangingName()) {
                    drawNameChange(g2);
                } else {
                    menu.drawMenu(g2);
                }
                return;
            }
            Graphics2D small = canvas.createGraphics();
            small.setFont(gameFont);
            small.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING, RenderingHints.VALUE_TEXT_ANTIALIAS_OFF);
            drawScreen(small);
            small.dispose();
            g2.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_NEAREST_NEIGHBOR);
            g2.drawImage(canvas, 0, 0, screenWidth, screenHeight, null);
        }
    }

    private void drawScreen(Graphics2D g2) {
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
                drawCentered(g2, "WORLD 1-1", 88);
                g2.drawImage(Sprites.get("mario").getSubimage(0, 48, 16, 16), 96, 105, null);
                g2.drawString("×", 120, 120);
                g2.drawString(String.format("%2d", level.getLives()), 136, 120);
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
        g2.drawString(playerName, 24, 24);
        g2.drawString(String.format("%06d", level.getScore()), 24, 32);
        g2.drawImage(Sprites.get("moneda_hud" + TileManager.glow(level.getFrame())), 88, 24, null);
        g2.drawString(String.format("×%02d", level.getCoins()), 96, 32);
        g2.drawString("WORLD", 144, 24);
        g2.drawString("1-1", 152, 32);
        g2.drawString("TIME", 200, 24);
        if (screen == Screen.PLAYING) {
            g2.drawString(String.format("%03d", level.getTime()), 208, 32);
        }
    }

    private void drawCentered(Graphics2D g2, String text, int y) {
        g2.setColor(new Color(0xfcfcfc));
        g2.drawString(text, (Level.WIDTH - g2.getFontMetrics().stringWidth(text)) / 2, y);
    }

    private void drawNameChange(Graphics2D g2) {
        g2.setFont(gameFont.deriveFont(24f));
        g2.setColor(Color.WHITE);
        String prompt = "INGRESE SU NOMBRE:";
        g2.drawString(prompt, (screenWidth - g2.getFontMetrics().stringWidth(prompt)) / 2, screenHeight / 2 - 50);
        String name = playerName.isEmpty() ? "_" : playerName;
        g2.drawString(name, (screenWidth - g2.getFontMetrics().stringWidth(name)) / 2, screenHeight / 2 + 20);
    }

    Level getLevel() {
        return level;
    }
}
