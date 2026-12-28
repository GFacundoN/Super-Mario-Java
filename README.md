# 🎮 Super Mario Java

[![Java](https://img.shields.io/badge/Java-ED8B00?style=for-the-badge&logo=openjdk&logoColor=white)](https://www.java.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](https://opensource.org/licenses/MIT)

[🇪🇸 Versión en Español](README_ES.md)

## ▶️ Play Online

**[Play in the browser](https://gfacundon.github.io/Super-Mario-Java/)** (computer, phone or tablet)

## Description

**Super Mario Java** is a recreation of the classic Super Mario Bros game developed in Java using Swing and AWT, with a JavaScript port for the browser. This project is an educational implementation that recreates the mechanics, physics, and gameplay of Nintendo's iconic platform game developed in 80s.

## Game Objective

The objective is to control Mario through a level full of obstacles and enemies to reach the flag at the end of the level. During the journey, the player must:

- **Defeat enemies** by jumping on them or using fireballs
- **Collect coins** by hitting special blocks
- **Obtain power-ups** to increase Mario's abilities
- **Complete the level** before time runs out
- **Survive** with a 3-life system

## ✨ Features

### 🎮 Game Mechanics

- **Realistic physics system** with gravity and precise collisions
- **Three Mario states**:
  - 🟥 **Small Mario**: Initial and vulnerable state
  - 🟦 **Super Mario**: Big Mario after collecting a mushroom
  - 🔥 **Fire Mario**: Can throw fireballs after collecting a fire flower
  
- **Smooth controls**:
  - Left/right movement (A/D or arrows)
  - Jump (W/Up arrow/Space)
  - Sprint (Shift)
  - Crouch (S/Down arrow - only when big)
  - Throw fireballs (X - Fire mode only)
  - Pause (ESC/P)

### 👾 Enemies and Obstacles

- **Goombas and Koopa Troopa**: 16 Goombas and a green Koopa, placed as in the original 1-1
- **Shells**: Kick them to defeat other enemies in a chain; they wake up after a while
- **Collision detection**: Precise hitbox system
- **Enemy death**: With animation and sound effect
- **Score system**: Points grow when chaining enemies, up to an extra life

### 🎁 Power-Ups

- **Super Mushroom**: Makes Mario grow
- **Fire Flower**: Grants the ability to throw fireballs
- **Star**: Temporary invincibility
- **1-UP Mushroom**: Extra life, inside a hidden block
- **Spawning animations**: Power-ups emerge from blocks
- **Independent physics**: Mushrooms move, flowers remain static

### 🧱 Block System

- **Lucky Blocks** (blocks with ?) - Contain coins or power-ups
- **Brick blocks** - Can be broken when Mario is big
- **Bump animation**: Blocks jump when hit
- **Destruction particles**: Visual effects when breaking bricks
- **Multi-coin brick**: Gives coins while its timer lasts
- **Pipes**: One of them leads to the underground bonus room (stand on it and press down)

### 🎵 Audio

- **Background music**: Classic Ground Theme
- **Generated sounds**: Flagpole, time countdown, extra life, fireworks, star and underground tunes are synthesized; files named `stomp.wav`, `oneup.wav`, `flagpole.wav`, `firework.wav`, `star.wav` or `underground.wav` in `src/res/sounds` replace them in both versions
- **Sound effects**:
  - Jump (small and big)
  - Coin collection
  - Power-up
  - Block breaking
  - Enemy death
  - Player death
  - Game Over
  - Stage Clear
  - Time warning (Hurry Up!)

### 🎨 Graphics and Animations

- **Animated sprites** for all Mario actions
- **Camera system** that follows the player
- **Smooth animations** at 60 FPS
- **Particles and visual effects**:
  - Brick fragments
  - Coin animation
  - Floating scores and fireworks
- **User interface** with custom retro font (Press Start 2P)

### 🎯 Game System

- **Life system**: 3 lives with transition screen
- **Timer**: 400 units of 24 frames (about 160 seconds); music speeds up at 100
- **Checkpoint**: Dying past the middle of the level restarts there
- **Coin counter**: 100 coins give an extra life
- **Temporary invulnerability**: After taking damage
- **Game Over**: Final screen when losing all lives
- **Victory**: Level completion animation with flag and castle
- **Main menu**:
  - Start game
  - Choose player name
  - Exit

### 🗺️ Level Design

- **World 1-1**: 212-column map with the layout of the original, plus the bonus room
- **World 1-2**: Underground level with moving platforms, a bonus room, a hidden room with pipes to other worlds (not made yet) and an outdoor exit with the flag
- **World 1-3**: Grass-topped islands over the void, with moving platforms, red Koopas that turn around at the edges and winged Koopas
- **Horizontal scrolling**: Camera only moves forward
- **Decorative elements**: Clouds, hills, bushes, castle
- **End flag**: Visual level objective
- **Varied design**: Platforms, stairs, pipes

## 🛠️ How It Was Made

### Project Architecture

The project follows an object-oriented architecture organized in packages:

#### 📦 `Main` Package
- **`Main.java`**: Application entry point
- **`GamePanel.java`**: Main game panel, handles game loop, screens and HUD
- **`Level.java`**: Level state: camera, enemies, blocks, score and ending
- **`Stage.java`**: Data of each world: maps, enemies and pipes
- **`Input.java`**: Buttons read on each frame
- **`Sprites.java`**: Sprite loading and color palettes
- **`Menu.java`**: Main menu system
- **`KeyHandler.java`**: Keyboard input management
- **`SoundManager.java`**: Sound effects system
- **`MusicManager.java`**: Background music system
- **`SoundSynth.java`**: Generated sounds and tunes

#### 📦 `Entity` Package
- **`Player.java`**: Player logic, physics, animations
- **`Enemy.java`**: Enemy behavior
- **`PowerUp.java`**: Power-ups (mushrooms, flower and star)
- **`Fireball.java`**: Fire Mario projectiles
- **`BrickParticle.java`**: Broken brick particles
- **`CoinAnimation.java`**: Coin animation
- **`FloatingScore.java`**: Points that rise on screen
- **`BlockBump.java`**: Hit block animation
- **`Platform.java`**: Platforms that move up and down
- **`FlagPole.java`**: End level flag
- **`Castle.java`**: Goal castle

#### 📦 `tile` Package
- **`TileManager.java`**: Tile and map system
- **Maps**: `src/res/map01*.txt` (1-1), `src/res/map02*.txt` (1-2) and `src/res/map03.txt` (1-3), one character per tile

#### 🌐 Web version
- **`index.html`** and **`web/`**: JavaScript port, without dependencies. Each game class has the same name as in Java and shares the sprites, maps and sounds in `src/res`
- **`web/game.js`**: Screens and HUD
- **`web/main.js`**: Loading, game loop and scaling
- **`web/touchControls.js`**: Touch device detection and on-screen buttons, with the controller art in `web/mando`
- **`web/audio.js`**, **`web/soundManager.js`**, **`web/musicManager.js`**: Web Audio API

### Technologies Used

- **Language**: Java 8+
- **Graphics**: Java Swing (JPanel, Graphics2D)
- **Audio**: Java Sound API (javax.sound.sampled)
- **Images**: ImageIO for PNG and GIF loading
- **Fonts**: TrueType Font (Press Start 2P)

### Technical Features

- **Game Loop**: Fixed 60 FPS steps
- **Collision system**: Rectangle bounds based
- **Custom physics**: Gravity, velocity, and acceleration
- **Tile-based rendering**: Tile-based rendering system
- **Rendering optimization**: Only draws tiles visible in camera
- **Resource management**: Efficient sprite and sound loading
- **Concurrent programming**: Threads for audio and game loop

### Physics System

```java
In pixels of the original (240 high, view widened to 16:9), per frame:
- Walking speed: 1.5
- Running speed: 2.5
- Jump velocity: 4 (5 when running)
- Max fall speed: 4
- Gravity: depends on speed and on holding the jump button
```

### Collision System

- Tile-based collision detection
- Player-enemy collisions
- Player-power-up collisions
- Projectile-enemy collisions
- Block collision detection

## 🎮 System Requirements

- Java Development Kit (JDK) 8 or higher
- Operating System: Windows, macOS, or Linux
- Minimum RAM: 256 MB
- Disk space: 50 MB

## 🚀 Installation and Execution

### Compile from source code

```bash
# Navigate to project directory
cd Super-Mario-Java

# Compile
javac -encoding UTF-8 -sourcepath src -d build/classes src/Main/Main.java

# Run (Windows)
java -cp "build/classes;src" Main.Main

# Run (Linux / macOS)
java -cp "build/classes:src" Main.Main
```

### Run the web version locally

The browser needs a local server, for example the one included in JDK 18 or higher:

```bash
jwebserver -p 8000
```

Then open http://localhost:8000/

### Test the web version

With Node.js 22 or higher:

```bash
node --test tests/*.test.mjs
```

### Run from JAR (if available)

```bash
java -jar SuperMarioJava.jar
```

## 🎮 Controls

| Action | Keys |
|--------|------|
| Move left | A / ← |
| Move right | D / → |
| Jump | W / ↑ / Space |
| Crouch | S / ↓ |
| Run | Shift |
| Shoot fireball | X / Shift |
| Enter the bonus pipe | S / ↓ |
| Pause | ESC / P |
| Full screen | F11 |
| Enter (menus) | Enter |

On phones and tablets the web version shows on-screen buttons: a pad to move and crouch, **A** to jump and **B** to run and shoot. Menu options are chosen by tapping them.

## 👥 Authors

- **Facundo Nicolas Gandolfo**
- **Lautaro Uriel Borges Cardoso**
- **Benjamin Salomon Paredes**

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

Copyright (c) 2024 Facundo Nicolas Gandolfo

## 🙏 Acknowledgments

- Nintendo for the original Super Mario Bros game
- Sprite and sound resources from the community
- Teachers who supported during the project development

## 📸 Screenshots

_The game faithfully recreates the classic Super Mario Bros experience with graphics, sounds, and mechanics from the original game._

---

⭐ If you like this project, give it a star on GitHub!
