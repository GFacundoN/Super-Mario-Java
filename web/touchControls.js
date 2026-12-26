/** Cuánto se agranda la zona de cada botón: un dedo entre los dos aprieta ambos. */
const BUTTON_MARGIN = 14;
/** Zona del centro de la cruceta que no marca ninguna dirección. */
const PAD_DEAD_ZONE = 8;
const KEYBOARD_KEYS = /^(Arrow|Key|Space|Enter|Shift)/;

/** Botones en pantalla para celulares y tabletas; aprietan las mismas teclas que el teclado. */
export class TouchControls {
    /** Teclas que mantiene apretadas cada dedo. */
    fingers = new Map();

    constructor(keys, game) {
        this.keys = keys;
        this.game = game;
        this.pad = document.getElementById('cruceta');
        this.jump = document.getElementById('saltar');
        this.run = document.getElementById('correr');
        keys.onReleaseAll = () => this.forgetFingers();

        this.follow(this.pad, event => this.padKeys(event));
        this.follow(document.getElementById('acciones'), event => this.actionKeys(event));
        document.getElementById('pausar').addEventListener('click', () => {
            const code = game.inMenu ? 'Enter' : 'KeyP';
            keys.press(code);
            keys.release(code);
        });
        this.setUpFullscreen(document.getElementById('completa'));
        this.detectDevice();
    }

    // ----------------------------------------------------------- dispositivo

    /** Empieza según el dispositivo y después sigue lo que se use: dedo o teclado. */
    detectDevice() {
        this.setEnabled(window.matchMedia('(pointer: coarse)').matches);
        window.addEventListener('pointerdown', event => {
            if (event.pointerType === 'touch') {
                this.setEnabled(true);
            }
        }, { capture: true });
        window.addEventListener('keydown', event => {
            if (KEYBOARD_KEYS.test(event.code)) {
                this.setEnabled(false);
            }
        });
        // Mantener apretado no debe abrir el menú del navegador
        window.addEventListener('contextmenu', event => {
            if (this.enabled) {
                event.preventDefault();
            }
        });
    }

    setEnabled(enabled) {
        if (enabled === this.enabled) {
            return;
        }
        this.enabled = enabled;
        document.body.classList.toggle('tactil', enabled);
        // Sin teclado físico, el nombre se escribe en un cuadro del navegador
        this.game.askName = enabled ? name => window.prompt('Ingresá tu nombre', name) : null;
    }

    setUpFullscreen(button) {
        const root = document.documentElement;
        button.hidden = !document.fullscreenEnabled;
        button.addEventListener('click', async () => {
            if (document.fullscreenElement) {
                document.exitFullscreen();
                return;
            }
            try {
                await root.requestFullscreen({ navigationUI: 'hide' });
                await screen.orientation.lock('landscape');
            } catch {
                // No todos los dispositivos dejan fijar la orientación
            }
        });
    }

    // ----------------------------------------------------------------- dedos

    /** Sigue cada dedo que baja en el elemento, aunque después se deslice afuera. */
    follow(element, keysAt) {
        element.addEventListener('pointerdown', event => {
            element.setPointerCapture(event.pointerId);
            this.hold(event.pointerId, keysAt(event));
        });
        element.addEventListener('pointermove', event => {
            if (this.fingers.has(event.pointerId)) {
                this.hold(event.pointerId, keysAt(event));
            }
        });
        for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
            element.addEventListener(type, event => {
                if (this.fingers.has(event.pointerId)) {
                    this.hold(event.pointerId, []);
                    this.fingers.delete(event.pointerId);
                }
            });
        }
    }

    /** Cambia lo que aprieta un dedo, sin soltar lo que sostiene otro. */
    hold(finger, codes) {
        const before = this.heldCodes();
        this.fingers.set(finger, codes);
        const after = this.heldCodes();
        for (const code of before) {
            if (!after.has(code)) {
                this.keys.release(code);
            }
        }
        for (const code of after) {
            if (!before.has(code)) {
                this.keys.press(code);
            }
        }
        this.showHeld(after);
    }

    /** Dibuja hundidos los botones apretados. */
    showHeld(after) {
        this.pad.dataset.direction = ['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp'].find(code => after.has(code)) ?? '';
        this.jump.classList.toggle('apretado', after.has('Space') || after.has('Enter'));
        this.run.classList.toggle('apretado', after.has('KeyX'));
    }

    /** Si algo tapó la página, el aviso de levantar el dedo puede no llegar nunca. */
    forgetFingers() {
        this.fingers.clear();
        this.showHeld(new Set());
    }

    heldCodes() {
        return new Set([...this.fingers.values()].flat());
    }

    padKeys(event) {
        const area = this.pad.getBoundingClientRect();
        const x = event.clientX - area.left - area.width / 2;
        const y = event.clientY - area.top - area.height / 2;
        if (Math.hypot(x, y) < PAD_DEAD_ZONE) {
            return [];
        }
        if (y > Math.abs(x)) {
            return ['ArrowDown'];
        }
        if (this.game.inMenu && -y > Math.abs(x)) {
            return ['ArrowUp']; // En la partida, arriba también salta: sólo sirve en el menú
        }
        return [x < 0 ? 'ArrowLeft' : 'ArrowRight'];
    }

    actionKeys(event) {
        const codes = [];
        if (isNear(this.jump, event)) {
            codes.push(this.game.inMenu ? 'Enter' : 'Space');
        }
        if (isNear(this.run, event)) {
            codes.push('KeyX');
        }
        return codes;
    }
}

function isNear(button, event) {
    const area = button.getBoundingClientRect();
    const radius = area.width / 2;
    return Math.hypot(event.clientX - area.left - radius, event.clientY - area.top - radius) <= radius + BUTTON_MARGIN;
}
