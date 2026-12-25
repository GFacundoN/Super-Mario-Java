package Main;

import java.awt.event.KeyEvent;
import java.awt.event.KeyListener;

public class KeyHandler implements KeyListener {
    
    public volatile boolean upPressed, downPressed, leftPressed, rightPressed, shiftPressed, enterPressed, xPressed;
    public volatile boolean pausePressed = false;
    public volatile boolean upArrowPressed;
    private boolean pauseHeld = false; // Evita alternar la pausa al mantener la tecla
    public volatile char lastKeyPressed = '\0'; // Última tecla presionada
    
    /** Olvida las teclas que el menú podría tomar como nuevas. */
    public void clearPresses() {
        upPressed = false;
        downPressed = false;
        enterPressed = false;
    }

    @Override
    public void keyTyped(KeyEvent e) {
    }

    @Override
    public void keyPressed(KeyEvent e) {
        int code = e.getKeyCode();
        
        // WASD y flechas para movimiento
        if (code == KeyEvent.VK_W || code == KeyEvent.VK_UP || code == KeyEvent.VK_SPACE) {
            upPressed = true;
        }
        if (code == KeyEvent.VK_W || code == KeyEvent.VK_UP) {
            upArrowPressed = true;
        }
        if (code == KeyEvent.VK_S || code == KeyEvent.VK_DOWN) {
            downPressed = true;
        }
        if (code == KeyEvent.VK_A || code == KeyEvent.VK_LEFT) {
            leftPressed = true;
        }
        if (code == KeyEvent.VK_D || code == KeyEvent.VK_RIGHT) {
            rightPressed = true;
        }
        if (code == KeyEvent.VK_SHIFT) {
            shiftPressed = true;  // Shift presionado
        }
        if (code == KeyEvent.VK_ENTER) {
            enterPressed = true;
        }
        if (code == KeyEvent.VK_X) {
            xPressed = true;
        }
        if (code == KeyEvent.VK_ESCAPE || code == KeyEvent.VK_P) {
            if (!pauseHeld) {
                pausePressed = true;
                pauseHeld = true;
            }
        }
        
        // Guardar la última tecla presionada como carácter (para nombres)
        // Permitir letras, números, espacios y backspace
        if (Character.isLetterOrDigit(e.getKeyChar()) || e.getKeyChar() == '\b' || e.getKeyChar() == ' ') {
            lastKeyPressed = e.getKeyChar();
        }
    }

    @Override
    public void keyReleased(KeyEvent e) {
        int code = e.getKeyCode();
        
        // WASD y flechas para movimiento
        if (code == KeyEvent.VK_W || code == KeyEvent.VK_UP || code == KeyEvent.VK_SPACE) {
            upPressed = false;
        }
        if (code == KeyEvent.VK_W || code == KeyEvent.VK_UP) {
            upArrowPressed = false;
        }
        if (code == KeyEvent.VK_S || code == KeyEvent.VK_DOWN) {
            downPressed = false;
        }
        if (code == KeyEvent.VK_A || code == KeyEvent.VK_LEFT) {
            leftPressed = false;
        }
        if (code == KeyEvent.VK_D || code == KeyEvent.VK_RIGHT) {
            rightPressed = false;
        }
        if (code == KeyEvent.VK_SHIFT) {
            shiftPressed = false;  // Shift soltado
        }
        if (code == KeyEvent.VK_ENTER) {
            enterPressed = false;
        }
        if (code == KeyEvent.VK_X) {
            xPressed = false;
        }
        if (code == KeyEvent.VK_ESCAPE || code == KeyEvent.VK_P) {
            pausePressed = false;
            pauseHeld = false;
        }
    }
}
