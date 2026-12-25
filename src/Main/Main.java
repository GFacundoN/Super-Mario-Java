package Main;

import java.awt.Dimension;
import java.awt.GraphicsConfiguration;
import java.awt.Insets;
import java.awt.KeyboardFocusManager;
import java.awt.Rectangle;
import java.awt.Toolkit;
import java.awt.event.KeyEvent;
import javax.swing.ImageIcon;
import javax.swing.JFrame;

public class Main {
    public static void main(String[] args) {
        JFrame window = new JFrame();
        window.setDefaultCloseOperation(JFrame.EXIT_ON_CLOSE);
        window.setTitle("Super Mario Java");

        // Cargar la imagen del icono
        try {
            ImageIcon logoIcon = new ImageIcon(Main.class.getResource("/res/icon.png"));
            window.setIconImage(logoIcon.getImage());
        } catch (Exception e) {
            System.err.println("Error al cargar el logo: " + e.getMessage());
        }

        GamePanel gamePanel = new GamePanel();
        window.add(gamePanel);

        fitWindow(window, gamePanel);
        window.setVisible(true);
        KeyboardFocusManager.getCurrentKeyboardFocusManager().addKeyEventDispatcher(event -> {
            if (event.getID() == KeyEvent.KEY_PRESSED && event.getKeyCode() == KeyEvent.VK_F11) {
                toggleFullScreen(window, gamePanel);
                return true;
            }
            return false;
        });

        gamePanel.startGameThread();
    }

    private static void fitWindow(JFrame window, GamePanel panel) {
        GraphicsConfiguration screen = window.getGraphicsConfiguration();
        Rectangle area = screen.getBounds();
        Insets taskbar = Toolkit.getDefaultToolkit().getScreenInsets(screen);
        window.pack();
        Insets border = window.getInsets();
        Dimension size = panel.sizeFor(
            area.width - taskbar.left - taskbar.right - border.left - border.right,
            area.height - taskbar.top - taskbar.bottom - border.top - border.bottom,
            screen.getDefaultTransform().getScaleX());
        panel.setPreferredSize(size);
        window.pack();
        window.setLocationRelativeTo(null);
    }

    /** Ventana sin bordes que ocupa toda la pantalla, o de vuelta a la normal. */
    private static void toggleFullScreen(JFrame window, GamePanel panel) {
        boolean full = !window.isUndecorated();
        window.dispose();
        window.setUndecorated(full);
        if (full) {
            window.setBounds(window.getGraphicsConfiguration().getBounds());
        } else {
            fitWindow(window, panel);
        }
        window.setVisible(true);
        panel.requestFocusInWindow();
    }
}
