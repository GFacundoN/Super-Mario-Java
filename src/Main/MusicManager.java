package Main;

import javax.sound.sampled.*;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.URL;
import java.util.HashMap;
import java.util.Map;

/** Música del nivel. Todas las pistas se cargan al abrir el juego para no frenarlo al cambiar. */
public class MusicManager {

    public static final String GROUND_THEME = "ground";
    public static final String GROUND_THEME_FAST = "ground_fast";
    public static final String STAR_THEME = "star";
    public static final String UNDERGROUND_THEME = "underground";
    public static final String UNDERGROUND_THEME_FAST = "underground_fast";

    private static final float VOLUME_DB = -10.0f;
    private static final double HURRY_SPEED = 1.3;

    private final Map<String, Clip> tracks = new HashMap<>();
    private Clip currentMusic;
    private String currentName;
    private boolean musicEnabled = true;

    public MusicManager() {
        loadGroundTheme();
        loadOptional(STAR_THEME, null, "/res/sounds/star.wav", SoundSynth.starTheme());
        loadOptional(UNDERGROUND_THEME, UNDERGROUND_THEME_FAST, "/res/sounds/underground.wav",
            SoundSynth.undergroundTheme());
    }

    private void loadGroundTheme() {
        try (AudioInputStream stream = open("/res/sounds/01.-Ground-Theme.wav")) {
            AudioFormat format = stream.getFormat();
            byte[] data = readAll(stream);
            addTracks(GROUND_THEME, GROUND_THEME_FAST, format, data);
        } catch (UnsupportedAudioFileException | IOException e) {
            System.err.println("⚠️ Error al cargar la música: " + e.getMessage());
        }
    }

    /** Usa el archivo si existe; si no, la melodía generada. */
    private void loadOptional(String name, String fastName, String path, byte[] fallback) {
        if (getClass().getResource(path) == null) {
            addTracks(name, fastName, SoundSynth.FORMAT, fallback);
            return;
        }
        try (AudioInputStream stream = open(path)) {
            addTracks(name, fastName, stream.getFormat(), readAll(stream));
        } catch (UnsupportedAudioFileException | IOException e) {
            System.err.println("⚠️ Error al cargar " + path + ": " + e.getMessage());
            addTracks(name, fastName, SoundSynth.FORMAT, fallback);
        }
    }

    private void addTracks(String name, String fastName, AudioFormat format, byte[] data) {
        addTrack(name, format, data);
        if (fastName != null) {
            addTrack(fastName, format, speedUp(data, format.getFrameSize()));
        }
    }

    private AudioInputStream open(String path) throws UnsupportedAudioFileException, IOException {
        URL url = getClass().getResource(path);
        if (url == null) {
            throw new IOException("no se encontró " + path);
        }
        return AudioSystem.getAudioInputStream(url);
    }

    private static byte[] readAll(InputStream stream) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buffer = new byte[65536];
        int count;
        while ((count = stream.read(buffer)) > 0) {
            out.write(buffer, 0, count);
        }
        return out.toByteArray();
    }

    /** Versión acelerada para los últimos 100 de tiempo. */
    private static byte[] speedUp(byte[] data, int frameSize) {
        int frames = (int) (data.length / frameSize / HURRY_SPEED);
        byte[] result = new byte[frames * frameSize];
        for (int i = 0; i < frames; i++) {
            System.arraycopy(data, (int) (i * HURRY_SPEED) * frameSize, result, i * frameSize, frameSize);
        }
        return result;
    }

    private void addTrack(String name, AudioFormat format, byte[] data) {
        try {
            Clip clip = AudioSystem.getClip();
            clip.open(format, data, 0, data.length);
            if (clip.isControlSupported(FloatControl.Type.MASTER_GAIN)) {
                ((FloatControl) clip.getControl(FloatControl.Type.MASTER_GAIN)).setValue(VOLUME_DB);
            }
            tracks.put(name, clip);
        } catch (LineUnavailableException | IllegalArgumentException e) {
            System.err.println("⚠️ Error al preparar la música " + name + ": " + e.getMessage());
        }
    }

    /** Pone una pista en bucle desde el principio; si ya es la actual no hace nada. */
    public void playMusic(String name) {
        if (!musicEnabled || name.equals(currentName)) {
            return;
        }
        stopMusic();
        currentName = name;
        currentMusic = tracks.get(name);
        if (currentMusic != null) {
            currentMusic.setFramePosition(0);
            currentMusic.loop(Clip.LOOP_CONTINUOUSLY);
        }
    }

    public void stopMusic() {
        if (currentMusic != null) {
            currentMusic.stop();
        }
        currentMusic = null;
        currentName = null;
    }

    public void pauseMusic() {
        if (currentMusic != null) {
            currentMusic.stop();
        }
    }

    public void resumeMusic() {
        if (currentMusic != null) {
            currentMusic.loop(Clip.LOOP_CONTINUOUSLY);
        }
    }

    public void setMusicEnabled(boolean enabled) {
        musicEnabled = enabled;
        if (!enabled) {
            stopMusic();
        }
    }

    public String getCurrentMusic() {
        return currentName;
    }
}
