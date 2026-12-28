import { STAGES } from './stage.js';
/** Carga por adelantado las imágenes, los mapas y la fuente, que comparte con la versión de escritorio. */
const BASE = new URL('../src/res/', import.meta.url);

const MAPS = STAGES.flatMap(stage => [stage.map, stage.bonusMap, stage.exitMap]).filter(name => name !== undefined);
const SPRITES = [
    'ala1', 'ala2', 'arbusto1', 'arbusto2', 'arbusto3', 'bandera', 'bandera_castillo', 'bola', 'cano_boca',
    'cano_cuerpo', 'cano_lateral', 'caparazon', 'caparazon_patas', 'castillo', 'colina',
    'colina_chica', 'escalera', 'estrella', 'explosion1', 'explosion2', 'explosion3', 'flor',
    'goomba1', 'goomba2', 'goomba_aplastado', 'hongo', 'koopa1', 'koopa2', 'ladrillo', 'ladrillo_sub',
    'mario', 'mastil', 'moneda1', 'moneda2', 'moneda3', 'moneda_hud1', 'moneda_hud2', 'moneda_hud3',
    'moneda_salto1', 'moneda_salto2', 'moneda_salto3', 'moneda_salto4', 'nube1', 'nube2',
    'nube3', 'pastocentro', 'pastoder', 'pastoizq', 'pedazo', 'piso', 'piso_sub', 'pregunta1', 'pregunta2', 'pregunta3', 'usado',
    'tierra', 'vida'
];

const maps = new Map();
const images = new Map();

export function resourceUrl(path) {
    return new URL(path, BASE).href;
}

export async function download(path) {
    const response = await fetch(resourceUrl(path));
    if (!response.ok) {
        throw new Error(`No se pudo cargar ${path} (${response.status})`);
    }
    return response;
}

export async function loadMaps() {
    await Promise.all(MAPS.map(async name => {
        const text = await (await download(name)).text();
        maps.set(name, text.split(/\r?\n/).filter(line => line !== ''));
    }));
}

async function loadImage(name, path) {
    const blob = await (await download(path)).blob();
    // Sin conversión de color: las paletas se cambian comparando valores exactos
    images.set(name, await createImageBitmap(blob, { colorSpaceConversion: 'none' }));
}

async function loadFont() {
    const font = new FontFace('Press Start 2P', `url(${resourceUrl('PressStart2P.ttf')})`);
    document.fonts.add(await font.load());
}

export function loadResources() {
    return Promise.all([
        loadMaps(), loadFont(), loadImage('titulo', 'fondoMenu.jpg'),
        ...SPRITES.map(name => loadImage(name, `nivel/${name}.png`))
    ]);
}

/** Copia nueva del mapa, una lista de caracteres por fila. */
export function loadMap(name) {
    return maps.get(name).map(row => [...row]);
}

export function getImage(name) {
    return images.get(name);
}
