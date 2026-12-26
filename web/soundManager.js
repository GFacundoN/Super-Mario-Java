import { audio, loadOptionalSound, loadSound, toBuffer } from './audio.js';
import { SoundSynth } from './soundSynth.js';

/** Efectos de sonido. Cada uno suena una sola vez a la vez, como en la versión de escritorio. */
export class SoundManager {
    static JUMP = 'jump';
    static JUMP_SMALL = 'jumpsmall';
    static COIN = 'coin';
    static POWER_UP = 'powerup';
    static ITEM_APPEAR = 'item';
    static BRICK_BREAK = 'brick';
    static BUMP = 'bump';
    static KICK_KILL = 'kickkill';
    static FIREBALL = 'fireball';
    static DEATH = 'death';
    static GAME_OVER = 'gameover';
    static PIPE_POWER_DOWN = 'pipepowerdown';
    static HURRY_UP = 'hurryup';
    static STAGE_CLEAR = 'stageclear';
    static STOMP = 'stomp';
    static ONE_UP = 'oneup';
    static FLAGPOLE = 'flagpole';
    static TICK = 'tick';
    static FIREWORK = 'firework';

    static FILES = [
        'jump', 'jumpsmall', 'coin', 'powerup', 'item', 'brick', 'bump', 'kickkill', 'fireball',
        'death', 'gameover', 'pipepowerdown', 'hurryup'
    ];

    /** Si existe un archivo con el nombre de estos sonidos, reemplaza al que ya estaba. */
    static OPTIONAL = [SoundManager.STOMP, SoundManager.ONE_UP, SoundManager.FLAGPOLE, SoundManager.FIREWORK];

    buffers = new Map();
    playing = new Map();

    constructor() {
        for (const name of SoundManager.FILES) {
            this.load(name, `${name}.wav`);
        }
        this.load(SoundManager.STAGE_CLEAR, 'smb_stage_clear.wav');
        const stomp = this.load(SoundManager.STOMP, 'kickkill.wav');
        this.addSynth(SoundManager.ONE_UP, SoundSynth.oneUp());
        this.addSynth(SoundManager.FLAGPOLE, SoundSynth.flagpole());
        this.addSynth(SoundManager.TICK, SoundSynth.tick());
        this.addSynth(SoundManager.FIREWORK, SoundSynth.firework());
        stomp.then(() => SoundManager.OPTIONAL.forEach(name => this.loadOptional(name)));
    }

    async load(name, file) {
        try {
            this.buffers.set(name, await loadSound(`sounds/${file}`));
        } catch (error) {
            console.error(`Error al cargar el sonido ${name}:`, error);
        }
    }

    async loadOptional(name) {
        const buffer = await loadOptionalSound(`sounds/${name}.wav`);
        if (buffer !== null) {
            this.buffers.set(name, buffer);
        }
    }

    addSynth(name, samples) {
        this.buffers.set(name, toBuffer(samples, SoundSynth.RATE));
    }

    playSound(name) {
        this.stopSound(name);
        const buffer = this.buffers.get(name);
        if (buffer === undefined) {
            return; // Todavía se está descargando
        }
        const source = audio.createBufferSource();
        source.buffer = buffer;
        source.connect(audio.destination);
        source.start();
        this.playing.set(name, source);
    }

    stopSound(name) {
        this.playing.get(name)?.stop();
        this.playing.delete(name);
    }

    stopAllSounds() {
        for (const name of [...this.playing.keys()]) {
            this.stopSound(name);
        }
    }
}
