/**
 * Datos de cada mundo: mapas, enemigos y columnas importantes. La lógica está en level.js.
 *
 * Cada enemigo es [columna que lo activa, y inicial, cantidad (0 = uno solo en esa columna),
 * tipo], ordenados por columna. Tipos: 0 Goomba, 1 Koopa, 2 Koopa rojo que no se cae y
 * 3 Koopa rojo con alas. exitMap es el mapa al aire libre al que lleva el
 * caño lateral del final; sin él, la bandera está en el mapa principal. warps indica a qué
 * mundo lleva el caño de cada columna; si ese mundo todavía no está en la lista, sale afuera. Cada plataforma móvil es
 * [x en pixeles, 1 si empieza subiendo].
 */
export const STAGES = [
    {
        name: '1-1',
        map: 'map01.txt',
        bonusMap: 'map01_bonus.txt',
        spawns: [
            [22, 0xb8, 0, 0], [40, 0xb8, 0, 0], [54, 0xb8, 2, 0], [80, 0x38, 0, 0], [82, 0x38, 0, 0],
            [100, 0xb8, 2, 0], [107, 0xb8, 0, 1], [117, 0xb8, 2, 0], [127, 0xb8, 2, 0], [131, 0xb8, 2, 0],
            [177, 0xb8, 2, 0],
        ],
        checkpointCol: 80,
        bonusPipeCol: 57,
        returnPipeCol: 163,
        hiddenBlockCol: 64,
        hiddenBlockRow: 8,
        flagCol: 198,
        castleCol: 202,
    },
    {
        name: '1-2',
        map: 'map02.txt',
        bonusMap: 'map02_bonus.txt',
        exitMap: 'map02_exit.txt',
        underground: true,
        spawns: [
            [16, 0xb8, 0, 0], [36, 0xb8, 0, 0], [38, 0xb8, 0, 0], [48, 0xb8, 0, 1], [60, 0xb8, 0, 0],
            [62, 0xb8, 0, 0], [70, 0xb8, 0, 1], [79, 0x78, 0, 0], [90, 0xb8, 0, 0], [92, 0xb8, 0, 0],
            [99, 0xb8, 0, 0], [101, 0xb8, 0, 0], [107, 0xb8, 0, 0], [113, 0xb8, 0, 1], [119, 0xb8, 0, 0],
            [130, 0xb8, 0, 0], [150, 0xb8, 0, 1],
        ],
        checkpointCol: 92,
        bonusPipeCol: 103,
        returnPipeCol: 115,
        hiddenBlockCol: 97,
        hiddenBlockRow: 9,
        exitPipeCol: 5,
        warps: { 178: '4-1', 182: '3-1', 186: '2-1' },
        platforms: [[2212, 1], [2268, 0], [2452, 1], [2508, 0]],
        flagCol: 24,
        castleCol: 29,
    },
    {
        name: '1-3',
        map: 'map03.txt',
        spawns: [
            [29, 0x78, 0, 2], [44, 0x28, 0, 2], [48, 0x40, 0, 3], [62, 0xb8, 0, 2], [74, 0x40, 0, 3],
            [79, 0x48, 0, 2], [102, 0x40, 0, 3], [107, 0x58, 0, 2], [111, 0x58, 0, 0], [124, 0x78, 0, 2],
            [127, 0x40, 0, 3], [136, 0xb8, 0, 0], [147, 0xb8, 0, 0], [149, 0xb8, 0, 0],
        ],
        checkpointCol: 64,
        platforms: [[1320, 1], [1440, 0]],
        flagCol: 152,
        castleCol: 156,
    },
];
