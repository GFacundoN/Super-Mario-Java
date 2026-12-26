import { download } from './resources.js';

/** Salida de audio compartida; el navegador la mantiene en silencio hasta la primera tecla o toque. */
export const audio = new AudioContext();

export function unlockAudio() {
    if (audio.state !== 'running') {
        audio.resume();
    }
}

export async function loadSound(path) {
    const data = await (await download(path)).arrayBuffer();
    return audio.decodeAudioData(data);
}

/** Convierte las muestras generadas por el programa en un sonido reproducible. */
export function toBuffer(samples, rate) {
    const buffer = audio.createBuffer(1, samples.length, rate);
    buffer.copyToChannel(samples, 0);
    return buffer;
}
