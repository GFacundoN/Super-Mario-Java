const RATE = 22050;
const OVERSAMPLING = 8;
const PULSE_LEVEL = 0.3;

/** Notas como [frecuencia en Hz, duración en ms]; frecuencia 0 es silencio. */
function melody(volume, decay, notes, triangle = false) {
    const samples = [];
    for (const [frequency, duration] of notes) {
        const length = Math.trunc(RATE * duration / 1000);
        for (let i = 0; i < length; i++) {
            const phase = i * frequency / RATE % 1;
            const envelope = Math.exp(-decay * i / length) * Math.min(1, (length - i) / 60);
            const wave = triangle ? 1 - 4 * Math.abs(phase - 0.5) : phase < 0.5 ? 1 : -1;
            samples.push(frequency === 0 ? 0 : wave * envelope * volume);
        }
    }
    return Float32Array.from(samples);
}

/**
 * Canal de onda cuadrada de la consola, con los mismos valores que usa el original.
 *
 * @param period  divisor de frecuencia: el tono es 111860,8 / (period + 1) Hz
 * @param volume  de 0 a 15
 * @param rising  acorta el divisor cada dos cuadros
 * @param restart reinicia la onda en los primeros cuatro de cada ocho cuadros
 */
function pulse(frames, period, volume, rising, restart) {
    const perFrame = Math.trunc(RATE / 60);
    const samples = new Float32Array(frames * perFrame);
    let phase = 0;
    let position = 0;
    for (let frame = 0; frame < frames; frame++) {
        if (rising && frame > 0 && frame % 2 === 0) {
            period -= (period >> 4) + 1;
        }
        if (restart && frame % 8 < 4) {
            phase = 0;
        }
        const step = 111860.8 / (period + 1) / RATE / OVERSAMPLING;
        for (let i = 0; i < perFrame; i++) {
            let high = 0;
            for (let k = 0; k < OVERSAMPLING; k++) {
                phase = (phase + step) % 1;
                high += phase >= 0.125 && phase < 0.625 ? 1 : -1;
            }
            samples[position++] = PULSE_LEVEL * volume / 15 * high / OVERSAMPLING;
        }
    }
    return samples;
}

/** Genera con ondas cuadradas los sonidos y melodías que no tienen archivo propio. */
export class SoundSynth {
    static RATE = RATE;

    static oneUp() {
        return melody(0.25, 1, [[660, 120], [784, 120], [1319, 120], [1047, 120], [1175, 120], [1568, 160]]);
    }

    /** Conteo del tiempo: un tono fijo que vuelve a empezar en cuatro de cada ocho cuadros. */
    static tick() {
        return pulse(410, 113, 8, false, true);
    }

    /** Bandera: arranca grave y sube un dieciseisavo cada dos cuadros. */
    static flagpole() {
        return pulse(64, 508, 9, true, false);
    }

    static firework() {
        const samples = new Float32Array(RATE * 0.6);
        let value = 0;
        for (let i = 0; i < samples.length; i++) {
            if (i % 14 === 0) {
                value = Math.random() * 2 - 1;
            }
            samples[i] = value * 0.4 * Math.exp(-5 * i / samples.length);
        }
        return samples;
    }

    /** Arpegio rápido y propio para la invencibilidad. */
    static starTheme() {
        const chords = [[392, 494, 587, 784], [440, 523, 659, 880], [392, 494, 587, 784], [349, 440, 523, 698]];
        return melody(0.16, 1.5, Array.from({ length: 32 }, (_, i) => [chords[i >> 3][i * 3 % 4], 85]));
    }

    /** Línea de bajo propia, con onda triangular, para la sala subterránea. */
    static undergroundTheme() {
        const line = [110, 0, 165, 0, 156, 0, 0, 0, 98, 0, 147, 0, 139, 0, 0, 0];
        return melody(0.5, 1, [...line.map(frequency => [frequency, 130]), [0, 520]], true);
    }
}
