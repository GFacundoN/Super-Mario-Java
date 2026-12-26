package Main;

import javax.sound.sampled.*;
import java.io.IOException;
import java.net.URL;
import java.util.HashMap;
import java.util.Map;

public class SoundManager {
    private Map<String, Clip> soundClips = new HashMap<>();
    private boolean soundEnabled = true;

    // Nombres de los sonidos del juego
    public static final String JUMP = "jump";
    public static final String JUMP_SMALL = "jumpsmall";
    public static final String COIN = "coin";
    public static final String POWER_UP = "powerup";
    public static final String ITEM_APPEAR = "item";
    public static final String BRICK_BREAK = "brick";
    public static final String BUMP = "bump";
    public static final String KICK_KILL = "kickkill";
    public static final String FIREBALL = "fireball";
    public static final String DEATH = "death";
    public static final String GAME_OVER = "gameover";
    public static final String PIPE_POWER_DOWN = "pipepowerdown";
    public static final String HURRY_UP = "hurryup";
    public static final String STAGE_CLEAR = "stageclear";
    public static final String STOMP = "stomp";
    public static final String ONE_UP = "oneup";
    public static final String FLAGPOLE = "flagpole";
    public static final String TICK = "tick";
    public static final String FIREWORK = "firework";

    public SoundManager() {
        loadSounds();
    }

    /**
     * Carga todos los sonidos del juego
     */
    private void loadSounds() {
        loadSound(JUMP, "/res/sounds/jump.wav");
        loadSound(JUMP_SMALL, "/res/sounds/jumpsmall.wav");
        loadSound(COIN, "/res/sounds/coin.wav");
        loadSound(POWER_UP, "/res/sounds/powerup.wav");
        loadSound(ITEM_APPEAR, "/res/sounds/item.wav");
        loadSound(BRICK_BREAK, "/res/sounds/brick.wav");
        loadSound(BUMP, "/res/sounds/bump.wav");
        loadSound(KICK_KILL, "/res/sounds/kickkill.wav");
        loadSound(FIREBALL, "/res/sounds/fireball.wav");
        loadSound(DEATH, "/res/sounds/death.wav");
        loadSound(GAME_OVER, "/res/sounds/gameover.wav");
        loadSound(PIPE_POWER_DOWN, "/res/sounds/pipepowerdown.wav");
        loadSound(HURRY_UP, "/res/sounds/hurryup.wav");
        loadSound(STAGE_CLEAR, "/res/sounds/smb_stage_clear.wav");
        loadSound(STOMP, "/res/sounds/kickkill.wav");
        loadSynth(ONE_UP, SoundSynth.oneUp());
        loadSynth(FLAGPOLE, SoundSynth.flagpole());
        loadSynth(TICK, SoundSynth.tick());
        loadSynth(FIREWORK, SoundSynth.firework());
        for (String name : new String[] {STOMP, ONE_UP, FLAGPOLE, FIREWORK}) {
            loadOptional(name);
        }
    }

    /** Si existe un archivo con el nombre del sonido, reemplaza al que ya estaba */
    private void loadOptional(String name) {
        String path = "/res/sounds/" + name + ".wav";
        if (getClass().getResource(path) != null) {
            loadSound(name, path);
        }
    }

    /** Carga un sonido generado por el programa */
    private void loadSynth(String name, byte[] data) {
        try {
            Clip clip = AudioSystem.getClip();
            clip.open(SoundSynth.FORMAT, data, 0, data.length);
            soundClips.put(name, clip);
        } catch (LineUnavailableException | IllegalArgumentException e) {
            System.err.println("⚠️ Error al cargar sonido " + name + ": " + e.getMessage());
        }
    }

    /**
     * Carga un sonido individual desde un archivo
     */
    private void loadSound(String name, String path) {
        try {
            URL soundURL = getClass().getResource(path);
            if (soundURL == null) {
                System.err.println("⚠️ No se encontró el archivo de sonido: " + path);
                return;
            }
            
            AudioInputStream audioStream = AudioSystem.getAudioInputStream(soundURL);
            AudioFormat baseFormat = audioStream.getFormat();
            
            AudioFormat decodedFormat = new AudioFormat(
                AudioFormat.Encoding.PCM_SIGNED,
                baseFormat.getSampleRate(),
                16,
                baseFormat.getChannels(),
                baseFormat.getChannels() * 2,
                baseFormat.getSampleRate(),
                false
            );
            
            AudioInputStream decodedStream = AudioSystem.getAudioInputStream(decodedFormat, audioStream);
            
            Clip clip = AudioSystem.getClip();
            clip.open(decodedStream);
            
            soundClips.put(name, clip);
            
        } catch (UnsupportedAudioFileException | IOException | LineUnavailableException e) {
            System.err.println("⚠️ Error al cargar sonido " + name + ": " + e.getMessage());
        }
    }

    /**
     * Reproduce un efecto de sonido
     */
    public void playSound(String soundName) {
        if (!soundEnabled) {
            return;
        }
        
        Clip clip = soundClips.get(soundName);
        if (clip != null) {
            new Thread(() -> {
                try {
                    synchronized (clip) {
                        if (clip.isRunning()) {
                            clip.stop();
                        }
                        clip.flush();
                        clip.setFramePosition(0);
                        clip.start();
                    }
                } catch (Exception e) {
                    System.err.println("⚠️ Error al reproducir sonido " + soundName + ": " + e.getMessage());
                }
            }).start();
        } else {
            System.err.println("⚠️ Sonido no encontrado: " + soundName);
        }
    }

    /**
     * Detiene un sonido específico
     */
    public void stopSound(String soundName) {
        Clip clip = soundClips.get(soundName);
        if (clip != null) {
            synchronized (clip) {
                clip.stop();
                clip.setFramePosition(0);
            }
        }
    }

    /**
     * Detiene todos los sonidos
     */
    public void stopAllSounds() {
        for (Map.Entry<String, Clip> entry : soundClips.entrySet()) {
            Clip clip = entry.getValue();
            if (clip != null) {
                try {
                    synchronized (clip) {
                        if (clip.isRunning()) {
                            clip.stop();
                            clip.setFramePosition(0);
                        }
                    }
                } catch (Exception e) {
                    // Ignorar errores al detener
                }
            }
        }
    }

    /**
     * Habilita o deshabilita los efectos de sonido
     */
    public void setSoundEnabled(boolean enabled) {
        this.soundEnabled = enabled;
        if (!enabled) {
            stopAllSounds();
        }
    }

    /**
     * Verifica si los sonidos están habilitados
     */
    public boolean isSoundEnabled() {
        return soundEnabled;
    }

    /**
     * Libera los recursos de audio
     */
    public void dispose() {
        for (Clip clip : soundClips.values()) {
            if (clip != null) {
                clip.close();
            }
        }
        soundClips.clear();
    }
}
