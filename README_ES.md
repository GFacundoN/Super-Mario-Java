# 🎮 Super Mario Java

[![Java](https://img.shields.io/badge/Java-ED8B00?style=for-the-badge&logo=openjdk&logoColor=white)](https://www.java.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](https://opensource.org/licenses/MIT)

## ▶️ Jugar Online

**[Jugar en el navegador](https://gfacundon.github.io/Super-Mario-Java/)** (computadora, celular o tableta)

## 📝 Descripción

**Super Mario Java** es una recreación del clásico juego Super Mario Bros desarrollada en Java utilizando Swing y AWT, con una versión en JavaScript para el navegador. Este proyecto es una implementación educativa que recrea la mecánica, física y jugabilidad del icónico juego de plataformas de Nintendo desarrollado en los 80.

## 🎯 Objetivo del Juego

El objetivo es controlar a Mario a través de un nivel lleno de obstáculos y enemigos para llegar hasta la bandera al final del nivel. Durante el recorrido, el jugador debe:

- **Derrotar enemigos** saltando sobre ellos o usando bolas de fuego
- **Recolectar monedas** golpeando bloques especiales
- **Obtener power-ups** para aumentar las habilidades de Mario
- **Completar el nivel** antes de que se acabe el tiempo
- **Sobrevivir** con un sistema de 3 vidas

## ✨ Características

### 🎮 Mecánicas de Juego

- **Sistema de física realista** con gravedad y colisiones precisas
- **Tres estados de Mario**:
  - 🟥 **Mario pequeño**: Estado inicial y vulnerable
  - 🟦 **Super Mario**: Mario grande después de recoger un hongo
  - 🔥 **Fire Mario**: Puede lanzar bolas de fuego tras recoger una flor de fuego
  
- **Controles fluidos**:
  - Movimiento izquierda/derecha (A/D o flechas)
  - Salto (W/Flecha arriba/Espacio)
  - Sprint (Shift)
  - Agacharse (S/Flecha abajo - solo cuando es grande)
  - Lanzar bolas de fuego (X - solo en modo Fire)
  - Pausa (ESC/P)

### 👾 Enemigos y Obstáculos

- **Goombas y Koopa Troopa**: 16 Goombas y un Koopa verde, ubicados como en el 1-1 original
- **Caparazones**: Se patean para eliminar enemigos en cadena; después de un rato despiertan
- **Detección de colisiones**: Sistema preciso de hitboxes
- **Muerte del enemigo**: Con animación y efecto de sonido
- **Sistema de puntos**: Encadenar enemigos da cada vez más, hasta una vida extra

### 🎁 Power-Ups

- **Super Hongo**: Hace crecer a Mario
- **Flor de Fuego**: Otorga la habilidad de lanzar bolas de fuego
- **Estrella**: Invencibilidad temporal
- **Hongo 1-UP**: Vida extra, dentro de un bloque oculto
- **Animaciones de spawning**: Los power-ups emergen de los bloques
- **Física independiente**: Los hongos se mueven, las flores permanecen estáticas

### 🧱 Sistema de Bloques

- **Lucky Blocks** (bloques con ?) - Contienen monedas o power-ups
- **Bloques de ladrillo** - Pueden romperse cuando Mario es grande
- **Animación de bump**: Los bloques saltan al ser golpeados
- **Partículas de destrucción**: Efectos visuales al romper ladrillos
- **Ladrillo de monedas**: Da monedas mientras dure su tiempo
- **Tuberías**: Una lleva a la sala subterránea (pararse encima y apretar abajo)

### 🎵 Audio

- **Música de fondo**: Tema clásico del Ground Theme
- **Sonidos generados**: La bandera, el conteo del tiempo, la vida extra, los fuegos artificiales y las melodías de la estrella y del subsuelo se sintetizan; los archivos `stomp.wav`, `oneup.wav`, `flagpole.wav`, `firework.wav`, `star.wav` o `underground.wav` en `src/res/sounds` los reemplazan en las dos versiones
- **Efectos de sonido**:
  - Salto (pequeño y grande)
  - Recolección de monedas
  - Power-up
  - Rotura de bloques
  - Muerte del enemigo
  - Muerte del jugador
  - Game Over
  - Stage Clear
  - Advertencia de tiempo (Hurry Up!)

### 🎨 Gráficos y Animaciones

- **Sprites animados** para todas las acciones de Mario
- **Sistema de cámara** que sigue al jugador
- **Animaciones fluidas** a 60 FPS
- **Partículas y efectos visuales**:
  - Fragmentos de ladrillos
  - Animación de monedas
  - Puntos flotantes y fuegos artificiales
- **Interfaz de usuario** con fuente retro personalizada (Press Start 2P)

### 🎯 Sistema de Juego

- **Sistema de vidas**: 3 vidas con pantalla de transición
- **Temporizador**: 400 unidades de 24 cuadros (unos 160 segundos); a los 100 la música se acelera
- **Punto de control**: Al morir pasada la mitad del nivel se vuelve a empezar desde ahí
- **Contador de monedas**: 100 monedas dan una vida extra
- **Invulnerabilidad temporal**: Después de recibir daño
- **Game Over**: Pantalla final al perder todas las vidas
- **Victoria**: Animación de completar nivel con bandera y castillo
- **Menú principal**:
  - Empezar juego
  - Elegir nombre del jugador
  - Salir

### 🗺️ Diseño de Nivel

- **Mundo 1-1**: Mapa de 212 columnas con la distribución del original, más la sala subterránea
- **Mundo 1-2**: Nivel subterráneo con plataformas móviles, sala secreta, un cuarto escondido con caños a otros mundos (todavía sin hacer) y salida al exterior con la bandera
- **Mundo 1-3**: Islas con pasto sobre el vacío, con plataformas móviles, Koopas rojos que dan la vuelta en los bordes y Koopas con alas
- **Scroll horizontal**: Cámara que sólo avanza
- **Elementos decorativos**: Nubes, colinas, arbustos, castillo
- **Bandera al final**: Objetivo visual del nivel
- **Diseño variado**: Plataformas, escaleras, tuberías

## 🛠️ Cómo se Hizo

### Arquitectura del Proyecto

El proyecto sigue una arquitectura orientada a objetos organizada en paquetes:

#### 📦 Paquete `Main`
- **`Main.java`**: Punto de entrada de la aplicación
- **`GamePanel.java`**: Panel principal del juego, maneja el game loop, las pantallas y el marcador
- **`Level.java`**: Estado del nivel: cámara, enemigos, bloques, puntaje y final
- **`Stage.java`**: Datos de cada mundo: mapas, enemigos y caños
- **`Input.java`**: Botones leídos en cada cuadro
- **`Sprites.java`**: Carga de sprites y paletas de colores
- **`Menu.java`**: Sistema de menú principal
- **`KeyHandler.java`**: Gestión de entrada del teclado
- **`SoundManager.java`**: Sistema de efectos de sonido
- **`MusicManager.java`**: Sistema de música de fondo
- **`SoundSynth.java`**: Sonidos y melodías generados

#### 📦 Paquete `Entity`
- **`Player.java`**: Lógica del jugador, física, animaciones
- **`Enemy.java`**: Comportamiento de enemigos
- **`PowerUp.java`**: Power-ups (hongos, flor y estrella)
- **`Fireball.java`**: Proyectiles de Fire Mario
- **`BrickParticle.java`**: Partículas de ladrillos rotos
- **`CoinAnimation.java`**: Animación de monedas
- **`FloatingScore.java`**: Puntos que suben por la pantalla
- **`BlockBump.java`**: Animación de bloques golpeados
- **`Platform.java`**: Plataformas que suben y bajan
- **`FlagPole.java`**: Bandera del final del nivel
- **`Castle.java`**: Castillo objetivo

#### 📦 Paquete `tile`
- **`TileManager.java`**: Sistema de tiles y mapas
- **Mapas**: `src/res/map01*.txt` (1-1), `src/res/map02*.txt` (1-2) y `src/res/map03.txt` (1-3), un carácter por bloque

#### 🌐 Versión web
- **`index.html`** y **`web/`**: Versión en JavaScript, sin dependencias. Cada clase del juego se llama igual que en Java y comparte los sprites, mapas y sonidos de `src/res`
- **`web/game.js`**: Pantallas y marcador
- **`web/main.js`**: Carga, bucle del juego y escalado
- **`web/touchControls.js`**: Detección de pantallas táctiles y botones en pantalla, con los dibujos del mando en `web/mando`
- **`web/audio.js`**, **`web/soundManager.js`**, **`web/musicManager.js`**: Web Audio API

### Tecnologías Utilizadas

- **Lenguaje**: Java 8+
- **Gráficos**: Java Swing (JPanel, Graphics2D)
- **Audio**: Java Sound API (javax.sound.sampled)
- **Imágenes**: ImageIO para carga de PNG y GIF
- **Fuentes**: TrueType Font (Press Start 2P)

### Características Técnicas

- **Game Loop**: Pasos fijos a 60 FPS
- **Sistema de colisiones**: Basado en Rectangle bounds
- **Física personalizada**: Gravedad, velocidad y aceleración
- **Tile-based rendering**: Sistema de renderizado basado en tiles
- **Optimización de renderizado**: Solo dibuja tiles visibles en cámara
- **Gestión de recursos**: Carga eficiente de sprites y sonidos
- **Programación concurrente**: Threads para audio y game loop

### Sistema de Física

```java
En pixeles del original (240 de alto, con la vista ensanchada a 16:9), por cuadro:
- Velocidad al caminar: 1.5
- Velocidad al correr: 2.5
- Velocidad de salto: 4 (5 corriendo)
- Velocidad máxima de caída: 4
- Gravedad: depende de la velocidad y de mantener el salto
```

### Sistema de Colisiones

- Detección de colisiones tile-based
- Colisiones jugador-enemigo
- Colisiones jugador-power-up
- Colisiones proyectil-enemigo
- Detección de colisiones con bloques

## 🎮 Requisitos del Sistema

- Java Development Kit (JDK) 8 o superior
- Sistema operativo: Windows, macOS o Linux
- RAM mínima: 256 MB
- Espacio en disco: 50 MB

## 🚀 Instalación y Ejecución

### Compilar desde código fuente

```bash
# Navegar al directorio del proyecto
cd Super-Mario-Java

# Compilar
javac -encoding UTF-8 -sourcepath src -d build/classes src/Main/Main.java

# Ejecutar (Windows)
java -cp "build/classes;src" Main.Main

# Ejecutar (Linux / macOS)
java -cp "build/classes:src" Main.Main
```

### Ejecutar la versión web en la computadora

El navegador necesita un servidor local, por ejemplo el que viene con el JDK 18 o superior:

```bash
jwebserver -p 8000
```

Después, abrir http://localhost:8000/

### Probar la versión web

Con Node.js 22 o superior:

```bash
node --test tests/*.test.mjs
```

### Ejecutar desde JAR (si está disponible)

```bash
java -jar SuperMarioJava.jar
```

## 🎮 Controles

| Acción | Teclas |
|--------|--------|
| Mover izquierda | A / ← |
| Mover derecha | D / → |
| Saltar | W / ↑ / Espacio |
| Agacharse | S / ↓ |
| Correr | Shift |
| Disparar bola de fuego | X / Shift |
| Entrar al caño de la sala | S / ↓ |
| Pausa | ESC / P |
| Pantalla completa | F11 |
| Enter (menús) | Enter |

En celulares y tabletas la versión web muestra botones en pantalla: una cruceta para moverse y agacharse, **A** para saltar y **B** para correr y disparar. Las opciones del menú se eligen tocándolas.

## 👥 Autores

- **Facundo Nicolas Gandolfo**
- **Lautaro Uriel Borges Cardoso**
- **Benjamin Salomon Paredes**

## 📄 Licencia

Este proyecto está licenciado bajo la Licencia MIT - ver el archivo [LICENSE](LICENSE) para más detalles.

Copyright (c) 2024 Facundo Nicolas Gandolfo

## 🙏 Agradecimientos

- Nintendo por el juego original Super Mario Bros
- Recursos de sprites y sonidos de la comunidad
- Profesores que apoyaron durante el desarrollo del proyecto

## 📸 Capturas de Pantalla

_El juego recrea fielmente la experiencia clásica de Super Mario Bros con gráficos, sonidos y mecánicas del juego original._

---

⭐ Si te gusta este proyecto, ¡dale una estrella en GitHub!
