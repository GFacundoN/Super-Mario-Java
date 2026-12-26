package Main;

import javax.sound.sampled.AudioFormat;

/** Genera con ondas cuadradas los sonidos y melodías que no tienen archivo propio. */
final class SoundSynth {

    static final AudioFormat FORMAT = new AudioFormat(22050, 16, 1, true, false);
    private static final int RATE = 22050;
    private static final int OVERSAMPLING = 8;
    private static final double PULSE_LEVEL = 0.3;

    private SoundSynth() {
    }

    /** Notas como {frecuencia en Hz, duración en ms}; frecuencia 0 es silencio. */
    private static byte[] melody(double volume, double decay, int[][] notes) {
        return melody(volume, decay, notes, false);
    }

    private static byte[] melody(double volume, double decay, int[][] notes, boolean triangle) {
        int total = 0;
        for (int[] note : notes) {
            total += RATE * note[1] / 1000;
        }
        byte[] data = new byte[total * 2];
        int position = 0;
        for (int[] note : notes) {
            int length = RATE * note[1] / 1000;
            for (int i = 0; i < length; i++) {
                double phase = (double) i * note[0] / RATE % 1;
                double envelope = Math.exp(-decay * i / length) * Math.min(1, (length - i) / 60.0);
                double wave = triangle ? 1 - 4 * Math.abs(phase - 0.5) : phase < 0.5 ? 1 : -1;
                double value = note[0] == 0 ? 0 : wave * envelope * volume;
                position = write(data, position, value);
            }
        }
        return data;
    }

    private static int write(byte[] data, int position, double value) {
        int sample = (int) (value * 32767);
        data[position] = (byte) sample;
        data[position + 1] = (byte) (sample >> 8);
        return position + 2;
    }

    static byte[] oneUp() {
        return melody(0.25, 1, new int[][] {{660, 120}, {784, 120}, {1319, 120}, {1047, 120}, {1175, 120}, {1568, 160}});
    }

    /** Conteo del tiempo: un tono fijo que vuelve a empezar en cuatro de cada ocho cuadros. */
    static byte[] tick() {
        return pulse(410, 113, 8, false, true);
    }

    /** Bandera: arranca grave y sube un dieciseisavo cada dos cuadros. */
    static byte[] flagpole() {
        return pulse(64, 508, 9, true, false);
    }

    /**
     * Canal de onda cuadrada de la consola, con los mismos valores que usa el original.
     *
     * @param period  divisor de frecuencia: el tono es 111860,8 / (period + 1) Hz
     * @param volume  de 0 a 15
     * @param rising  acorta el divisor cada dos cuadros
     * @param restart reinicia la onda en los primeros cuatro de cada ocho cuadros
     */
    private static byte[] pulse(int frames, int period, int volume, boolean rising, boolean restart) {
        int perFrame = RATE / 60;
        byte[] data = new byte[frames * perFrame * 2];
        double phase = 0;
        int position = 0;
        for (int frame = 0; frame < frames; frame++) {
            if (rising && frame > 0 && frame % 2 == 0) {
                period -= (period >> 4) + 1;
            }
            if (restart && frame % 8 < 4) {
                phase = 0;
            }
            double step = 111860.8 / (period + 1) / RATE / OVERSAMPLING;
            for (int i = 0; i < perFrame; i++) {
                int high = 0;
                for (int k = 0; k < OVERSAMPLING; k++) {
                    phase = (phase + step) % 1;
                    high += phase >= 0.125 && phase < 0.625 ? 1 : -1;
                }
                position = write(data, position, PULSE_LEVEL * volume / 15 * high / OVERSAMPLING);
            }
        }
        return data;
    }

    static byte[] firework() {
        byte[] data = new byte[RATE * 6 / 10 * 2];
        java.util.Random random = new java.util.Random(7);
        double value = 0;
        int position = 0;
        for (int i = 0; i < data.length / 2; i++) {
            if (i % 14 == 0) {
                value = random.nextDouble() * 2 - 1;
            }
            position = write(data, position, value * 0.4 * Math.exp(-5.0 * i * 2 / data.length));
        }
        return data;
    }

    /** Arpegio rápido y propio para la invencibilidad. */
    static byte[] starTheme() {
        int[][] chords = {{392, 494, 587, 784}, {440, 523, 659, 880}, {392, 494, 587, 784}, {349, 440, 523, 698}};
        int[][] notes = new int[32][];
        for (int i = 0; i < notes.length; i++) {
            notes[i] = new int[] {chords[i / 8][i * 3 % 4], 85};
        }
        return melody(0.16, 1.5, notes);
    }

    /** Línea de bajo propia, con onda triangular, para la sala subterránea. */
    static byte[] undergroundTheme() {
        int[] line = {110, 0, 165, 0, 156, 0, 0, 0, 98, 0, 147, 0, 139, 0, 0, 0};
        int[][] notes = new int[line.length + 1][];
        for (int i = 0; i < line.length; i++) {
            notes[i] = new int[] {line[i], 130};
        }
        notes[line.length] = new int[] {0, 520};
        return melody(0.5, 1, notes, true);
    }
}
