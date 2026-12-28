import test from 'node:test';
import assert from 'node:assert/strict';
import { Enemy, FakeSounds, Input, Level, Player, PowerUp, hold, levelAt, newLevel } from './entorno.mjs';

import { STAGES } from '../web/stage.js';

const { Mode } = Level;

test('velocidades al caminar y al correr', () => {
    const level = newLevel();
    hold(level, 'R', 100);
    assert.equal(level.player.getSpeedX(), 0x18);
    const fast = newLevel();
    hold(fast, 'RB', 90);
    assert.equal(fast.player.getSpeedX(), 0x28);
});

test('mantener el salto no lo repite', () => {
    const level = levelAt(5);
    hold(level, 'A', 200);
    assert.equal(level.player.state, Player.GROUND);
});

test('el bloque "?" da una moneda y queda usado', () => {
    const level = levelAt(16);
    hold(level, 'A', 40);
    hold(level, '', 30);
    assert.equal(level.coins, 1);
    assert.equal(level.score, 200);
    assert.equal(level.tiles.at(16, 9), 'U');
});

test('el hongo agranda y la flor da fuego', () => {
    const level = levelAt(21);
    hold(level, 'A', 40);
    assert.equal(level.powerUp.type, PowerUp.Type.MUSHROOM);
    level.collect(level.powerUp);
    hold(level, '', 70);
    assert.equal(level.player.status, Player.SUPER);
    level.collect(new PowerUp(level, PowerUp.Type.FIRE_FLOWER, 0, 0));
    assert.equal(level.player.status, Player.FIRE);
});

test('pisar un Goomba suma y tocarlo de costado mata', () => {
    const level = levelAt(19);
    level.enemies.push(new Enemy(level, Enemy.Type.GOOMBA, 306, 0xb8));
    level.player.place(304, 0x80);
    hold(level, '', 40);
    assert.equal(level.score, 100);

    const other = levelAt(19);
    other.enemies.push(new Enemy(other, Enemy.Type.GOOMBA, 334, 0xb8));
    hold(other, '', 60);
    assert.equal(other.mode, Mode.DYING);
});

test('el caño 57 lleva a la sala', () => {
    const level = levelAt(57);
    level.player.place(57 * 16 + 8, 112);
    hold(level, '', 10);
    hold(level, 'D', 60);
    assert.ok(level.tiles.isUnderground());
});

test('cien monedas dan una vida', () => {
    const level = newLevel();
    level.coins = 99;
    level.addCoin();
    assert.equal(level.lives, 4);
    assert.equal(level.coins, 0);
});

test('la bandera termina el nivel', () => {
    const level = levelAt(194);
    hold(level, 'R', 30);
    hold(level, 'RA', 60); // El mástil se apoya en un bloque: hay que saltarlo
    assert.notEqual(level.mode, Mode.PLAYING);
    hold(level, '', 3000);
    assert.equal(level.mode, Mode.FINISHED);
});

function world12() {
    const level = newLevel();
    level.startNextStage();
    level.nextSpawn = level.stage.spawns.length;
    level.enemies = [];
    return level;
}

test('al terminar el 1-1 sigue el 1-2 con lo ganado', () => {
    const level = newLevel();
    level.score = 5000;
    level.coins = 12;
    level.player.status = Player.FIRE;
    assert.ok(level.hasNextStage());
    level.startNextStage();
    assert.equal(level.getStageName(), '1-2');
    assert.deepEqual([level.score, level.coins, level.time, level.player.status], [5000, 12, 400, Player.FIRE]);
    assert.ok(level.tiles.isUnderground());
    assert.ok(level.hasNextStage());
    level.startNextStage();
    assert.equal(level.getStageName(), '1-3');
    assert.ok(!level.hasNextStage());
});

test('en el 1-3 los Koopas rojos no se caen de su plataforma', () => {
    const level = newLevel();
    level.stage = STAGES[2];
    level.begin();
    level.enemies = [new Enemy(level, Enemy.Type.KOOPA, 13 * 16, 0xb8, true)];
    level.player.place(5 * 16, 0x40);
    level.tiles.set(8, 13, '.'); // Isla de la columna 9 a la 15
    for (let i = 0; i < 1500; i++) {
        level.enemies[0].checkBlocks();
        level.enemies[0].move();
        assert.equal(level.enemies[0].getY(), 0xb8);
    }
});

test('el Koopa con alas sube y baja en su lugar y al pisarlo sigue caminando', () => {
    const level = levelAt(19);
    const koopa = new Enemy(level, Enemy.Type.KOOPA, 25 * 16, 0x40, true, true);
    level.enemies.push(koopa);
    const heights = new Set();
    for (let i = 0; i < 400; i++) {
        hold(level, '', 1);
        heights.add(koopa.getY());
        assert.equal(koopa.getX(), 25 * 16);
    }
    assert.deepEqual([Math.min(...heights), Math.max(...heights)], [0x40, 0x80]);
    level.player.place(25 * 16, koopa.getY() - 40);
    while (koopa.flying) {
        hold(level, '', 1);
        assert.equal(level.mode, Mode.PLAYING);
    }
    level.player.place(20 * 16, 0x10);
    hold(level, '', 60);
    assert.ok(!koopa.isDefeated() && !koopa.isStomped());
    assert.equal(koopa.getY(), 0xb8);
    assert.notEqual(koopa.getX(), 25 * 16);
});

test('el 1-3 termina en la bandera y reaparece sobre piso', () => {
    const level = newLevel();
    level.stage = STAGES[2];
    level.checkpointReached = true;
    level.begin();
    hold(level, '', 60);
    assert.equal(level.mode, Mode.PLAYING);
    assert.equal(level.player.getY(), Level.GROUND_Y);
    level.cameraX = level.originalCamera = 135 * 16;
    level.player.place(148 * 16, Level.GROUND_Y);
    level.enemies = [];
    level.nextSpawn = level.stage.spawns.length;
    hold(level, 'R', 30);
    hold(level, 'RA', 60);
    hold(level, '', 3000);
    assert.equal(level.mode, Mode.FINISHED);
});

test('en el 1-2 la sala vuelve al subsuelo y guarda el punto de control', () => {
    const level = world12();
    level.cameraX = level.originalCamera = 95 * 16;
    level.player.place(103 * 16 + 8, 0x70);
    hold(level, '', 10);
    hold(level, 'D', 130);
    assert.equal(level.area, 'BONUS');
    level.player.place(11 * 16, Level.GROUND_Y);
    hold(level, 'R', 260);
    assert.equal(level.area, 'MAIN');
    assert.ok(level.tiles.isUnderground());
    level.start();
    assert.equal(level.cameraX, level.stage.checkpointCol * 16);
});

test('el 1-2 sale afuera por el caño y termina en la bandera', () => {
    const level = world12();
    level.cameraX = level.originalCamera = 140 * 16;
    level.player.place(163 * 16, 0x80);
    hold(level, 'R', 300);
    assert.equal(level.area, 'EXIT');
    assert.ok(!level.tiles.isUnderground());
    level.cameraX = level.originalCamera = 5 * 16;
    level.player.place(20 * 16, Level.GROUND_Y);
    hold(level, 'R', 30);
    hold(level, 'RA', 60);
    hold(level, '', 3000);
    assert.equal(level.mode, Mode.FINISHED);
});

test('los enemigos del 1-2 y del 1-3 aparecen en lugares libres y con piso', () => {
    const level = world12();
    checkSpawns(level);
    level.startNextStage();
    checkSpawns(level);
});

function checkSpawns(level) {
    for (const [col, y, , kind] of level.stage.spawns) {
        if (kind === 3) {
            continue; // Vuela
        }
        const floor = (y + 24) / 16;
        assert.notEqual(level.tiles.at(col, floor), '.', `sin piso en ${col}`);
        assert.equal(level.tiles.at(col, floor - 1) + level.tiles.at(col, floor - 2), '..', `tapado en ${col}`);
    }
}

test('se puede caminar por encima del techo y bajar al cuarto escondido', () => {
    const level = world12();
    level.cameraX = level.originalCamera = 158 * 16;
    level.player.place(163 * 16, 0);
    hold(level, 'R', 60);
    assert.equal(level.player.getY(), 0);
    for (let i = 0; i < 400 && level.player.getY() < 0x50; i++) {
        hold(level, 'R', 1);
    }
    hold(level, '', 60);
    assert.ok(level.player.getX() >= 177 * 16 && level.player.getY() >= 0x80);
    level.player.place(182 * 16 + 8, 0x80);
    hold(level, '', 5);
    hold(level, 'D', 120);
    assert.equal(level.area, 'EXIT');
});

test('cada caño del cuarto escondido lleva a su mundo cuando existe', () => {
    for (const [col, name] of [[178, '4-1'], [182, '3-1'], [186, '2-1']]) {
        STAGES.push({ ...STAGES[0], name }); // Mundo de prueba
        try {
            const level = world12();
            level.cameraX = level.originalCamera = 164 * 16;
            level.player.place(col * 16 + 8, 0x80);
            hold(level, '', 5);
            hold(level, 'D', 60);
            assert.equal(level.mode, Mode.FINISHED);
            assert.ok(level.hasNextStage());
            level.startNextStage();
            assert.equal(level.getStageName(), name);
        } finally {
            STAGES.pop();
        }
    }
});

test('cada ladrillo de monedas del 1-2 tiene su propio tiempo', () => {
    const level = world12();
    const bricks = level.tiles.map.flatMap((row, i) => row.flatMap((tile, col) => tile === 'C' ? [[col, i + 2]] : []));
    for (const [col, row] of bricks) {
        level.brickCoinTimer = 0; // Se agotó el del ladrillo anterior
        level.hitBlock(col, row);
        assert.equal(level.blockBumps.at(-1).tile, 'C');
    }
});

test('la plataforma lleva a Mario y desde arriba se llega al techo', () => {
    const level = world12();
    level.cameraX = level.originalCamera = 130 * 16;
    const platform = level.platforms[0];
    level.player.place(platform.x + 4, platform.y - 32);
    const start = level.player.getY();
    hold(level, '', 135);
    assert.equal(level.player.getY(), platform.y - 32);
    assert.ok(level.player.getY() < start - 100);
    hold(level, 'LA', 45);
    hold(level, '', 40);
    assert.equal(level.player.getY(), 0);
});

test('la pausa corta el sonido del conteo y al seguir vuelve', () => {
    const sounds = new FakeSounds();
    const level = newLevel(sounds);
    level.mode = Mode.TIME_BONUS;
    level.time = 100;
    hold(level, '', 20);
    level.silenceTick();
    assert.deepEqual(sounds.stopped, ['tick']);
    hold(level, '', 20);
    assert.equal(sounds.played.filter(name => name === 'tick').length, 2);
});

test('partidas al azar: sin errores, trabas ni valores rotos', () => {
    let seed = 7;
    const random = limit => {
        seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
        return (seed >>> 8) % limit;
    };
    for (let game = 0; game < 150; game++) {
        const level = levelAt([5, 25, 60, 90, 130, 185][random(6)]);
        level.nextSpawn = 0;
        level.player.status = random(3);
        const pressed = new Array(6).fill(false);
        let same = 0;
        for (let i = 0; i < 4000 && level.lives > 0 && level.mode !== Mode.FINISHED; i++) {
            if (random(10) === 0) {
                const button = random(6);
                pressed[button] = button === 1 ? random(4) > 0 : random(3) === 0;
            }
            const before = level.mode;
            level.update(new Input(...pressed));
            same = level.mode === before ? same + 1 : 0;
            assert.ok(level.mode === Mode.PLAYING || same < 1500, `trabado en ${level.mode}`);
            assert.ok(Number.isInteger(level.player.posX) && Number.isInteger(level.player.posY));
            assert.ok(level.time >= 0 && level.cameraX <= 211 * 16 - Level.WIDTH);
            if (level.mode === Mode.DEAD && level.lives > 0) {
                level.start();
            }
        }
    }
});
