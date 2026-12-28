import { audio, loadOptionalSound, loadSound, toBuffer } from './audio.js';
import { SoundSynth } from './soundSynth.js';

const GROUND_THEME_FILE = '../../web/ground-theme.wav'; // Relativo a src/res

/** Música del nivel, siempre en bucle. El tema principal es el mismo archivo en un solo canal, para que pese menos. */
export class MusicManager {
    static GROUND_THEME = 'ground';
    static GROUND_THEME_FAST = 'ground_fast';
    static STAR_THEME = 'star';
    static UNDERGROUND_THEME = 'underground';
    static UNDERGROUND_THEME_FAST = 'underground_fast';
    static NORMAL_THEME = { ground_fast: 'ground', underground_fast: 'underground' };

    static VOLUME = 10 ** (-10 / 20); // -10 dB
    static HURRY_SPEED = 1.3;

    tracks = new Map();
    output = audio.createGain();
    currentName = null;
    source = null;
    paused = false;
    /** Segundos de la pista ya reproducidos y momento desde el que se cuentan. */
    position = 0;
    startedAt = 0;

    constructor() {
        this.output.gain.value = MusicManager.VOLUME;
        this.output.connect(audio.destination);
        this.tracks.set(MusicManager.STAR_THEME, toBuffer(SoundSynth.starTheme(), SoundSynth.RATE));
        this.tracks.set(MusicManager.UNDERGROUND_THEME, toBuffer(SoundSynth.undergroundTheme(), SoundSynth.RATE));
        this.loadGroundTheme();
        this.loadOptional(MusicManager.STAR_THEME);
        this.loadOptional(MusicManager.UNDERGROUND_THEME);
    }

    async loadGroundTheme() {
        try {
            const buffer = await loadSound(GROUND_THEME_FILE);
            this.tracks.set(MusicManager.GROUND_THEME, buffer);
            // Si ya le tocaba sonar, empieza al terminar la descarga
            this.start();
        } catch (error) {
            console.error('Error al cargar la música:', error);
        }
    }

    /** Usa el archivo propio, si existe, en vez de la melodía generada. */
    async loadOptional(name) {
        const buffer = await loadOptionalSound(`sounds/${name}.wav`);
        if (buffer !== null) {
            this.tracks.set(name, buffer);
        }
    }

    /** Pone una pista en bucle desde el principio; si ya es la actual no hace nada. */
    playMusic(name) {
        if (name === this.currentName) {
            return;
        }
        this.stopMusic();
        this.currentName = name;
        this.start();
    }

    stopMusic() {
        this.halt();
        this.currentName = null;
        this.position = 0;
        this.paused = false;
    }

    pauseMusic() {
        this.halt();
        this.paused = true;
    }

    resumeMusic() {
        this.paused = false;
        this.start();
    }

    get speed() {
        return this.currentName in MusicManager.NORMAL_THEME ? MusicManager.HURRY_SPEED : 1;
    }

    start() {
        const buffer = this.tracks.get(MusicManager.NORMAL_THEME[this.currentName] ?? this.currentName);
        if (buffer === undefined || this.source !== null || this.paused) {
            return;
        }
        this.source = audio.createBufferSource();
        this.source.buffer = buffer;
        this.source.loop = true;
        this.source.playbackRate.value = this.speed;
        this.source.connect(this.output);
        this.source.start(0, this.position % buffer.duration);
        this.startedAt = audio.currentTime;
    }

    halt() {
        if (this.source !== null) {
            this.position += (audio.currentTime - this.startedAt) * this.speed;
            this.source.stop();
            this.source = null;
        }
    }
}
