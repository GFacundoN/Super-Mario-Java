import { Level } from './level.js';
import { TileManager } from './tileManager.js';
import { Sprites } from './sprites.js';
import { SoundManager } from './soundManager.js';
import { Menu } from './menu.js';
import { drawCentered, drawString } from './text.js';

const Screen = Object.freeze({
    MENU: 'MENU', LIVES: 'LIVES', PLAYING: 'PLAYING', TIME_UP: 'TIME_UP', GAME_OVER: 'GAME_OVER', VICTORY: 'VICTORY'
});

const MAX_NAME = 8;
const LIVES_FRAMES = 150;
const TIME_UP_FRAMES = 120;
const GAME_OVER_FRAMES = 300;
const VICTORY_FRAMES = 480;

/** Pantallas del juego y marcador. Avanza un cuadro por llamada a update(). */
export class Game {
    playerName = '';
    screen = Screen.MENU;
    screenFrames = 0;
    paused = false;
    level = null;
    /** Pide el nombre fuera del juego, donde no hay teclado; null para escribirlo en pantalla. */
    askName = null;

    constructor(keys, sounds, music) {
        this.keys = keys;
        this.sounds = sounds;
        this.music = music;
        this.menu = new Menu(this);
    }

    update() {
        this.screenFrames++;
        switch (this.screen) {
            case Screen.MENU:
                if (this.menu.changingName) {
                    this.updateNameChange();
                } else {
                    this.menu.update(this.keys);
                }
                break;
            case Screen.LIVES:
                if (this.screenFrames >= LIVES_FRAMES) {
                    this.show(Screen.PLAYING);
                }
                break;
            case Screen.PLAYING:
                this.updateLevel();
                break;
            case Screen.TIME_UP:
                if (this.screenFrames >= TIME_UP_FRAMES) {
                    this.continueOrEnd();
                }
                break;
            default:
                if (this.screenFrames >= (this.screen === Screen.GAME_OVER ? GAME_OVER_FRAMES : VICTORY_FRAMES)) {
                    this.showMenu();
                }
                break;
        }
    }

    updateLevel() {
        if (this.keys.pausePressed) {
            this.keys.pausePressed = false;
            this.setPaused(!this.paused);
        }
        if (this.paused) {
            return;
        }
        this.level.update(this.keys.readInput());
        if (this.level.getMode() === Level.Mode.DEAD) {
            if (this.level.getTime() === 0) {
                this.show(Screen.TIME_UP);
            } else {
                this.continueOrEnd();
            }
        } else if (this.level.getMode() === Level.Mode.FINISHED) {
            if (this.level.hasNextStage()) {
                this.level.startNextStage();
                this.show(Screen.LIVES);
            } else {
                this.show(Screen.VICTORY);
            }
        }
    }

    setPaused(paused) {
        this.paused = paused;
        if (paused) {
            this.music.pauseMusic();
            this.level.silenceTick();
        } else {
            this.music.resumeMusic();
            this.keys.clearTaps();
        }
    }

    /** Al cambiar de pestaña el navegador deja de dibujar: la partida queda en pausa. */
    pauseIfPlaying() {
        if (this.screen === Screen.PLAYING && !this.paused) {
            this.setPaused(true);
        }
    }

    continueOrEnd() {
        if (this.level.getLives() > 0) {
            this.level.start();
            this.show(Screen.LIVES);
        } else {
            this.sounds.playSound(SoundManager.GAME_OVER);
            this.show(Screen.GAME_OVER);
        }
    }

    show(screen) {
        this.screen = screen;
        this.screenFrames = 0;
        this.keys.pausePressed = false;
        this.keys.clearTaps();
    }

    showMenu() {
        this.music.stopMusic();
        this.sounds.stopAllSounds();
        this.keys.clearPresses();
        this.show(Screen.MENU);
    }

    startNewGame() {
        this.playerName ||= 'MARIO';
        this.level = new Level(this.sounds, this.music);
        this.paused = false;
        this.show(Screen.LIVES);
    }

    get inMenu() {
        return this.screen === Screen.MENU;
    }

    /** Toque o clic en la pantalla, en pixeles del juego. */
    tap(y) {
        if (this.inMenu && !this.menu.changingName) {
            this.menu.tap(y, this.keys);
        }
    }

    updateNameChange() {
        if (this.askName !== null) {
            this.menu.changingName = false;
            const name = this.askName(this.playerName) ?? this.playerName;
            this.playerName = name.replace(/[^\p{L}\p{N} ]/gu, '').trim().toUpperCase().slice(0, MAX_NAME);
            this.keys.releaseAll(); // El cuadro se queda con los avisos de soltar
            return;
        }
        const key = this.keys.lastKeyPressed;
        if (this.keys.enterPressed) {
            this.menu.changingName = false;
            this.keys.clearPresses();
        } else if (key === 'Backspace') {
            this.playerName = this.playerName.slice(0, -1);
        } else if (this.playerName.length < MAX_NAME) {
            this.playerName += key.toUpperCase();
        }
        this.keys.lastKeyPressed = '';
    }

    // --------------------------------------------------------------- dibujo

    draw(ctx) {
        if (this.screen === Screen.MENU && !this.menu.changingName) {
            this.menu.draw(ctx);
            return;
        }
        if (this.screen === Screen.PLAYING) {
            this.level.draw(ctx);
            this.drawHud(ctx);
            if (this.paused) {
                drawCentered(ctx, 'PAUSA', 120);
            }
            return;
        }

        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, Level.WIDTH, Level.HEIGHT);
        if (this.screen === Screen.MENU) {
            drawCentered(ctx, 'INGRESE SU NOMBRE:', 104);
            drawCentered(ctx, this.playerName || '_', 128);
            return;
        }
        this.drawHud(ctx);
        switch (this.screen) {
            case Screen.LIVES:
                drawCentered(ctx, 'WORLD ' + this.level.getStageName(), 88);
                Sprites.drawPart(ctx, Sprites.get('mario'), 0, 48, 16, 16, Level.EXTRA + 96, 105);
                drawString(ctx, '×', Level.EXTRA + 120, 120);
                drawString(ctx, String(this.level.getLives()).padStart(2), Level.EXTRA + 136, 120);
                break;
            case Screen.TIME_UP:
                drawCentered(ctx, 'TIME UP', 136);
                break;
            case Screen.GAME_OVER:
                drawCentered(ctx, 'GAME OVER', 136);
                break;
            default:
                drawCentered(ctx, '¡VICTORIA!', 88);
                drawCentered(ctx, `PUNTAJE ${this.level.getScore()}`, 120);
                drawCentered(ctx, `MONEDAS ${this.level.getCoins()}`, 136);
                drawCentered(ctx, `ENEMIGOS ${this.level.getKills()}`, 152);
                drawCentered(ctx, `VIDAS ${this.level.getLives()}`, 168);
                break;
        }
    }

    drawHud(ctx) {
        const level = this.level;
        drawString(ctx, this.playerName, 40, 24);
        drawString(ctx, String(level.getScore()).padStart(6, '0'), 40, 32);
        ctx.drawImage(Sprites.get('moneda_hud' + TileManager.glow(level.getFrame())), 144, 24);
        drawString(ctx, '×' + String(level.getCoins()).padStart(2, '0'), 152, 32);
        drawString(ctx, 'WORLD', 248, 24);
        drawString(ctx, this.level.getStageName(), 256, 32);
        drawString(ctx, 'TIME', 355, 24);
        if (this.screen === Screen.PLAYING) {
            drawString(ctx, String(level.getTime()).padStart(3, '0'), 363, 32);
        }
    }
}
