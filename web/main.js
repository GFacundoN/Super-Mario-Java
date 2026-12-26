import { Level } from './level.js';
import { Game } from './game.js';
import { KeyHandler } from './keyHandler.js';
import { SoundManager } from './soundManager.js';
import { MusicManager } from './musicManager.js';
import { TouchControls } from './touchControls.js';
import { loadResources } from './resources.js';
import { unlockAudio } from './audio.js';

const FRAME = 1000 / 60;
/** Diferencia con la que se considera que la pantalla va justo a 60 cuadros. */
const FRAME_TOLERANCE = 2;
const MAX_STEPS = 5;

const screen = document.getElementById('pantalla');
const message = document.getElementById('mensaje');

function createCanvas(width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
}

/** Agranda la imagen al lugar disponible conservando el 16:9. */
class Display {
    canvas = createCanvas(Level.WIDTH, Level.HEIGHT);
    ctx = this.canvas.getContext('2d', { alpha: false });
    enlarged = createCanvas(1, 1);

    constructor() {
        new ResizeObserver(() => this.fit()).observe(screen.parentElement);
        this.fit();
    }

    fit() {
        const area = screen.parentElement;
        const ratio = window.devicePixelRatio;
        const zoom = Math.max(1, Math.min(area.clientWidth * ratio / Level.WIDTH, area.clientHeight * ratio / Level.HEIGHT));
        screen.width = Math.round(Level.WIDTH * zoom);
        screen.height = Math.round(Level.HEIGHT * zoom);
        screen.style.width = `${screen.width / ratio}px`;
        screen.style.height = `${screen.height / ratio}px`;
        const steps = Math.ceil(zoom);
        this.enlarged.width = Level.WIDTH * steps;
        this.enlarged.height = Level.HEIGHT * steps;
        this.show();
    }

    /** Primero a un múltiplo entero y recién después al tamaño justo: así no hay pixeles desparejos. */
    show() {
        const big = this.enlarged.getContext('2d', { alpha: false });
        big.imageSmoothingEnabled = false;
        big.drawImage(this.canvas, 0, 0, this.enlarged.width, this.enlarged.height);
        screen.getContext('2d', { alpha: false }).drawImage(this.enlarged, 0, 0, screen.width, screen.height);
    }
}

function run(game, display) {
    let last = performance.now();
    let pending = FRAME;

    function onFrame(now) {
        requestAnimationFrame(onFrame);
        const elapsed = now - last;
        last = now;
        pending += Math.abs(elapsed - FRAME) < FRAME_TOLERANCE ? FRAME : elapsed;
        // Después de una demora larga se sigue desde ahora, sin acelerar el juego
        pending = Math.min(pending, MAX_STEPS * FRAME);
        if (pending < FRAME) {
            return;
        }
        while (pending >= FRAME) {
            pending -= FRAME;
            game.update();
        }
        game.draw(display.ctx);
        display.show();
    }
    requestAnimationFrame(onFrame);
}

async function start() {
    await loadResources();
    const keys = new KeyHandler(window);
    const game = new Game(keys, new SoundManager(), new MusicManager());
    new TouchControls(keys, game);
    // Con el dedo, el navegador recién habilita el sonido al levantarlo
    for (const type of ['keydown', 'pointerdown', 'pointerup', 'touchend']) {
        window.addEventListener(type, unlockAudio);
    }
    screen.addEventListener('click', event => game.tap(event.offsetY * Level.HEIGHT / screen.clientHeight));
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            game.pauseIfPlaying();
        }
    });
    message.remove();
    run(game, new Display());
}

start().catch(error => {
    console.error(error);
    message.textContent = 'No se pudo cargar el juego. Probá recargar la página.';
});
