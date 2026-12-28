/** Lo mínimo del navegador para correr la lógica del juego en Node. */
import { readFile } from 'node:fs/promises';

globalThis.fetch = async url => {
    try {
        const data = await readFile(new URL(url));
        return { ok: true, status: 200, text: async () => data.toString('utf8') };
    } catch {
        return { ok: false, status: 404 };
    }
};
globalThis.AudioContext = class {
};

const { loadMaps } = await import('../web/resources.js');
await loadMaps();
export const { Level } = await import('../web/level.js');
export const { Enemy } = await import('../web/enemy.js');
export const { Player } = await import('../web/player.js');
export const { PowerUp } = await import('../web/powerUp.js');
export const { Input } = await import('../web/input.js');
export const { KeyHandler } = await import('../web/keyHandler.js');

/** Anota los sonidos pedidos en vez de reproducirlos. */
export class FakeSounds {
    played = [];
    stopped = [];
    playSound(name) {
        this.played.push(name);
    }
    stopSound(name) {
        this.stopped.push(name);
    }
    stopAllSounds() {
    }
}

export const silentMusic = { playMusic() { }, stopMusic() { } };

export function newLevel(sounds = new FakeSounds()) {
    return new Level(sounds, silentMusic);
}

/** Nivel sin enemigos, con Mario apoyado en una columna. */
export function levelAt(col) {
    const level = newLevel();
    const camera = Math.max(0, col * 16 - 200);
    level.cameraX = camera;
    level.originalCamera = camera;
    level.nextSpawn = level.stage.spawns.length;
    level.enemies = [];
    level.player.place(col * 16, Level.GROUND_Y);
    return level;
}

/** Botones: L, R, U, D, A (salto) y B (correr). */
export function hold(level, buttons, frames) {
    const has = button => buttons.includes(button);
    const input = new Input(has('L'), has('R'), has('U'), has('D'), has('A'), has('B'));
    for (let i = 0; i < frames; i++) {
        level.update(input);
    }
}
