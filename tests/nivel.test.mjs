import test from 'node:test';
import assert from 'node:assert/strict';
import { Enemy, FakeSounds, Input, Level, Player, PowerUp, hold, levelAt, newLevel } from './entorno.mjs';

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
            assert.ok(level.time >= 0 && level.cameraX <= Level.MAX_CAMERA);
            if (level.mode === Mode.DEAD && level.lives > 0) {
                level.start();
            }
        }
    }
});
