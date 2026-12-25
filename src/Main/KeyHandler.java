package Main;

import java.awt.event.KeyEvent;
import java.awt.event.KeyListener;
import java.util.HashSet;
import java.util.Set;

public class KeyHandler implements KeyListener {
    
    public volatile boolean upPressed, downPressed, leftPressed, rightPressed, shiftPressed, enterPressed, xPressed;
    public volatile boolean pausePressed = false;
    public volatile boolean upArrowPressed;
    private boolean pauseHeld = false; // Evita alternar la pausa al mantener la tecla
    private final Set<Integer> held = new HashSet<>();
    private boolean lastWasLeft; // Con izquierda y derecha juntas manda la última
    private boolean jumpTapped; // Toque más corto que un cuadro
    private boolean runTapped;
    public volatile char lastKeyPressed = '\0'; // Última tecla presionada
    
    /** Olvida las teclas que el menú podría tomar como nuevas. */
    public void clearPresses() {
        upPressed = false;
        downPressed = false;
        enterPressed = false;
    }

    /** Botones para un cuadro del juego. */
    public synchronized Input readInput() {
        boolean both = leftPressed && rightPressed;
        Input input = new Input(leftPressed && (!both || lastWasLeft), rightPressed && (!both || !lastWasLeft),
            upArrowPressed, downPressed, upPressed || jumpTapped, shiftPressed || xPressed || runTapped);
        clearTaps();
        return input;
    }

    /** Olvida los toques hechos fuera de la partida. */
    public synchronized void clearTaps() {
        jumpTapped = false;
        runTapped = false;
    }

    /** Suelta todo: al perder el foco la ventana no recibe más avisos del teclado. */
    public synchronized void releaseAll() {
        held.clear();
        upPressed = upArrowPressed = downPressed = leftPressed = rightPressed = false;
        shiftPressed = xPressed = enterPressed = false;
        pausePressed = pauseHeld = false;
        jumpTapped = runTapped = false;
    }

    private boolean isHeld(int... codes) {
        for (int code : codes) {
            if (held.contains(code)) {
                return true;
            }
        }
        return false;
    }

    @Override
    public void keyTyped(KeyEvent e) {
    }

    @Override
    public synchronized void keyPressed(KeyEvent e) {
        int code = e.getKeyCode();
        boolean first = held.add(code); // Falso cuando es la repetición automática
        
        // WASD y flechas para movimiento
        if (code == KeyEvent.VK_W || code == KeyEvent.VK_UP || code == KeyEvent.VK_SPACE) {
            upPressed = true;
            jumpTapped |= first;
        }
        if (code == KeyEvent.VK_W || code == KeyEvent.VK_UP) {
            upArrowPressed = true;
        }
        if (code == KeyEvent.VK_S || code == KeyEvent.VK_DOWN) {
            downPressed = true;
        }
        if (code == KeyEvent.VK_A || code == KeyEvent.VK_LEFT) {
            leftPressed = true;
            lastWasLeft |= first;
        }
        if (code == KeyEvent.VK_D || code == KeyEvent.VK_RIGHT) {
            rightPressed = true;
            lastWasLeft &= !first;
        }
        if (code == KeyEvent.VK_SHIFT) {
            runTapped |= first;
            shiftPressed = true;  // Shift presionado
        }
        if (code == KeyEvent.VK_ENTER) {
            enterPressed = true;
        }
        if (code == KeyEvent.VK_X) {
            runTapped |= first;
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
    public synchronized void keyReleased(KeyEvent e) {
        int code = e.getKeyCode();
        held.remove(code);
        
        // WASD y flechas para movimiento
        if (code == KeyEvent.VK_W || code == KeyEvent.VK_UP || code == KeyEvent.VK_SPACE) {
            upPressed = isHeld(KeyEvent.VK_W, KeyEvent.VK_UP, KeyEvent.VK_SPACE);
        }
        if (code == KeyEvent.VK_W || code == KeyEvent.VK_UP) {
            upArrowPressed = isHeld(KeyEvent.VK_W, KeyEvent.VK_UP);
        }
        if (code == KeyEvent.VK_S || code == KeyEvent.VK_DOWN) {
            downPressed = isHeld(KeyEvent.VK_S, KeyEvent.VK_DOWN);
        }
        if (code == KeyEvent.VK_A || code == KeyEvent.VK_LEFT) {
            leftPressed = isHeld(KeyEvent.VK_A, KeyEvent.VK_LEFT);
        }
        if (code == KeyEvent.VK_D || code == KeyEvent.VK_RIGHT) {
            rightPressed = isHeld(KeyEvent.VK_D, KeyEvent.VK_RIGHT);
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
