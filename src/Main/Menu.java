package Main;

import tile.TileManager;

import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.IOException;
import java.io.InputStream;
import javax.imageio.ImageIO;

public class Menu {

    // Recorte del cartel dentro de fondoMenu.jpg, donde cada pixel del original ocupa 3,2
    private static final int LOGO_X = 210, LOGO_Y = 66, LOGO_WIDTH = 605, LOGO_HEIGHT = 317;

    private GamePanel gp;
    private String[] menuOptions = {"EMPEZAR EL JUEGO", "ELEGIR NOMBRE", "SALIR"}; // Opciones del menú
    private int selectedOption = 0; // Opción seleccionada
    private BufferedImage logo; // Cartel del título
    private final TileManager scenery = new TileManager("/res/map01.txt", false); // Comienzo del nivel de fondo
    private boolean isChangingName = false; // Si el usuario está en el modo de cambiar nombre

    public Menu(GamePanel gp) {
        this.gp = gp;

        try (InputStream stream = getClass().getResourceAsStream("/res/fondoMenu.jpg")) {
            if (stream == null) {
                throw new IOException("No se encontró la imagen fondoMenu.jpg");
            }
            logo = ImageIO.read(stream).getSubimage(LOGO_X, LOGO_Y, LOGO_WIDTH, LOGO_HEIGHT);
        } catch (IOException e) {
            e.printStackTrace();
        }
    }

    public void drawMenu(Graphics2D g2) {
        scenery.drawBackground(g2, 0, Level.WIDTH, Level.HEIGHT);
        for (int x = 0; x < Level.WIDTH; x += TileManager.SIZE) {
            scenery.drawTile(g2, TileManager.GROUND, x, 208, 0);
            scenery.drawTile(g2, TileManager.GROUND, x, 224, 0);
        }
        g2.drawImage(Sprites.get("mario").getSubimage(0, 48, 16, 16), 40, 193, null);

        int width = LOGO_WIDTH * 10 / 32;
        int logoX = (Level.WIDTH - width) / 2;
        g2.drawImage(logo, logoX, 20, width, LOGO_HEIGHT * 10 / 32, null);

        for (int i = 0; i < menuOptions.length; i++) {
            int y = 144 + i * 16;
            GamePanel.drawCentered(g2, menuOptions[i], y);
            if (i == selectedOption) {
                int textWidth = g2.getFontMetrics().stringWidth(menuOptions[i]);
                g2.drawImage(Sprites.get("hongo"), (Level.WIDTH - textWidth) / 2 - 22, y - 12, null);
            }
        }
    }

    public void updateMenu() {
        // Navegar por el menú usando teclas arriba y abajo
        if (gp.keyH.upPressed) {
            selectedOption = (selectedOption - 1 + menuOptions.length) % menuOptions.length;
            gp.keyH.upPressed = false;
        }
        if (gp.keyH.downPressed) {
            selectedOption = (selectedOption + 1) % menuOptions.length;
            gp.keyH.downPressed = false;
        }
        // Confirmar opción con Enter
        if (gp.keyH.enterPressed) {
            selectMenuOption();
            gp.keyH.enterPressed = false;
        }
    }

    public void selectMenuOption() {
        if (selectedOption == 0) {
            if (gp.playerName.isEmpty()) {
                gp.playerName = "MARIO";
            }
            gp.startNewGame();
        } else if (selectedOption == 1) {
            gp.keyH.lastKeyPressed = '\0'; // Descartar la tecla usada para navegar
            isChangingName = true; // Cambiar a modo de cambio de nombre
        } else if (selectedOption == 2) {
            System.exit(0); // Salir del juego
        }
    }

    public boolean isChangingName() {
        return isChangingName;
    }

    public void setChangingName(boolean changingName) {
        isChangingName = changingName;
    }
}
