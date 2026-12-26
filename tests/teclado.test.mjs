import test from 'node:test';
import assert from 'node:assert/strict';
import { KeyHandler } from './entorno.mjs';

const newKeys = () => new KeyHandler(new EventTarget());

test('con izquierda y derecha juntas manda la última', () => {
    const keys = newKeys();
    keys.press('ArrowRight');
    keys.press('ArrowLeft');
    assert.ok(keys.readInput().left);
    keys.press('ArrowRight'); // Repetición automática
    assert.ok(keys.readInput().left);
    keys.release('ArrowLeft');
    assert.ok(keys.readInput().right);
});

test('un toque más corto que un cuadro igual salta, una sola vez', () => {
    const keys = newKeys();
    keys.press('Space');
    keys.release('Space');
    assert.ok(keys.readInput().jump);
    assert.ok(!keys.readInput().jump);
});

test('mantener la pausa no la alterna', () => {
    const keys = newKeys();
    keys.press('KeyP');
    keys.pausePressed = false;
    keys.press('KeyP');
    assert.ok(!keys.pausePressed);
});

test('al perder el foco suelta todo y avisa a los botones táctiles', () => {
    const keys = newKeys();
    let warned = false;
    keys.onReleaseAll = () => {
        warned = true;
    };
    keys.press('KeyD');
    keys.releaseAll();
    assert.equal(keys.readInput().direction(), 0);
    assert.ok(warned);
});
