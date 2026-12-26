import { Level } from './level.js';
import { TileManager } from './tileManager.js';
import { Sprites } from './sprites.js';
import { drawCentered, textWidth } from './text.js';

// Recorte del cartel dentro de fondoMenu.jpg, donde cada pixel del original ocupa 3,2
const LOGO = { x: 210, y: 66, width: 605, height: 317 };
const FIRST_OPTION_Y = 144;
const OPTION_HEIGHT = 16;

export class Menu {
    options = ['EMPEZAR EL JUEGO', 'ELEGIR NOMBRE'];
    selected = 0;
    changingName = false;
    scenery = new TileManager('map01.txt', false); // Comienzo del nivel de fondo

    constructor(game) {
        this.game = game;
    }

    draw(ctx) {
        this.scenery.drawBackground(ctx, 0, Level.WIDTH, Level.HEIGHT);
        for (let x = 0; x < Level.WIDTH; x += TileManager.SIZE) {
            this.scenery.drawTile(ctx, TileManager.GROUND, x, 208, 0);
            this.scenery.drawTile(ctx, TileManager.GROUND, x, 224, 0);
        }
        Sprites.drawPart(ctx, Sprites.get('mario'), 0, 48, 16, 16, 40, 193);

        const width = Math.trunc(LOGO.width * 10 / 32);
        const height = Math.trunc(LOGO.height * 10 / 32);
        ctx.drawImage(Sprites.get('titulo'), LOGO.x, LOGO.y, LOGO.width, LOGO.height,
            (Level.WIDTH - width) >> 1, 20, width, height);

        this.options.forEach((option, i) => {
            const y = FIRST_OPTION_Y + i * OPTION_HEIGHT;
            drawCentered(ctx, option, y);
            if (i === this.selected) {
                ctx.drawImage(Sprites.get('hongo'), ((Level.WIDTH - textWidth(option)) >> 1) - 22, y - 12);
            }
        });
    }

    update(keys) {
        const count = this.options.length;
        if (keys.upPressed) {
            this.selected = (this.selected - 1 + count) % count;
            keys.upPressed = false;
        }
        if (keys.downPressed) {
            this.selected = (this.selected + 1) % count;
            keys.downPressed = false;
        }
        if (keys.enterPressed) {
            keys.enterPressed = false;
            this.choose(keys);
        }
    }

    /** Elige la opción tocada; la primera y la última aceptan un poco más allá de su renglón. */
    tap(y, keys) {
        const row = (y - FIRST_OPTION_Y + 12) / OPTION_HEIGHT;
        if (row < -1 || row >= this.options.length + 1) {
            return;
        }
        this.selected = Math.max(0, Math.min(this.options.length - 1, Math.floor(row)));
        this.choose(keys);
    }

    choose(keys) {
        if (this.selected === 0) {
            this.game.startNewGame();
        } else {
            keys.lastKeyPressed = ''; // Descartar la tecla usada para navegar
            this.changingName = true;
        }
    }
}
