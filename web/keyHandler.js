import { Input } from './input.js';

const JUMP = ['KeyW', 'ArrowUp', 'Space'];
const UP = ['KeyW', 'ArrowUp'];
const DOWN = ['KeyS', 'ArrowDown'];
const LEFT = ['KeyA', 'ArrowLeft'];
const RIGHT = ['KeyD', 'ArrowRight'];
const RUN = ['ShiftLeft', 'ShiftRight', 'KeyX'];
const PAUSE = ['Escape', 'KeyP'];
const ENTER = ['Enter', 'NumpadEnter'];
// Teclas con las que el navegador movería la página o cambiaría el foco
const BROWSER_KEYS = [...JUMP, ...DOWN, ...LEFT, ...RIGHT, 'Backspace'];

export class KeyHandler {
    upPressed = false;
    downPressed = false;
    enterPressed = false;
    pausePressed = false;
    /** Última letra, número, espacio o 'Backspace', para escribir el nombre. */
    lastKeyPressed = '';
    /** Aviso para quien mantiene teclas apretadas por su cuenta, como los botones táctiles. */
    onReleaseAll = null;

    held = new Set();
    lastWasLeft = false; // Con izquierda y derecha juntas manda la última
    jumpTapped = false; // Toque más corto que un cuadro
    runTapped = false;

    constructor(target) {
        target.addEventListener('keydown', event => this.keyPressed(event));
        target.addEventListener('keyup', event => this.release(event.code));
        target.addEventListener('blur', () => this.releaseAll());
    }

    /** Olvida las teclas que el menú podría tomar como nuevas. */
    clearPresses() {
        this.upPressed = false;
        this.downPressed = false;
        this.enterPressed = false;
    }

    /** Botones para un cuadro del juego. */
    readInput() {
        const left = this.isHeld(LEFT);
        const right = this.isHeld(RIGHT);
        const both = left && right;
        const input = new Input(left && (!both || this.lastWasLeft), right && (!both || !this.lastWasLeft),
            this.isHeld(UP), this.isHeld(DOWN), this.isHeld(JUMP) || this.jumpTapped, this.isHeld(RUN) || this.runTapped);
        this.clearTaps();
        return input;
    }

    /** Olvida los toques hechos fuera de la partida. */
    clearTaps() {
        this.jumpTapped = false;
        this.runTapped = false;
    }

    /** Suelta todo: al perder el foco la página no recibe más avisos del teclado. */
    releaseAll() {
        this.held.clear();
        this.clearPresses();
        this.clearTaps();
        this.pausePressed = false;
        this.onReleaseAll?.();
    }

    isHeld(codes) {
        return codes.some(code => this.held.has(code));
    }

    keyPressed(event) {
        if (event.ctrlKey || event.altKey || event.metaKey) {
            return; // Atajos del navegador
        }
        const code = event.code;
        if (BROWSER_KEYS.includes(code)) {
            event.preventDefault();
        }
        this.press(code);
        if (/^[\p{L}\p{N} ]$/u.test(event.key) || event.key === 'Backspace') {
            this.lastKeyPressed = event.key;
        }
    }

    release(code) {
        this.held.delete(code);
    }

    press(code) {
        const first = !this.held.has(code); // Falso cuando es la repetición automática
        this.held.add(code);

        if (JUMP.includes(code)) {
            this.upPressed = true;
            this.jumpTapped ||= first;
        }
        if (DOWN.includes(code)) {
            this.downPressed = true;
        }
        if (first && (LEFT.includes(code) || RIGHT.includes(code))) {
            this.lastWasLeft = LEFT.includes(code);
        }
        if (RUN.includes(code)) {
            this.runTapped ||= first;
        }
        if (ENTER.includes(code)) {
            this.enterPressed = true;
        }
        if (PAUSE.includes(code) && first) {
            this.pausePressed = true;
        }
    }
}
