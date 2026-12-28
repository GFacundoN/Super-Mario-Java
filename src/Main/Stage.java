package Main;

/** Datos de cada mundo: mapas, enemigos y columnas importantes. La lógica está en Level. */
final class Stage {

    /**
     * Cada enemigo es {columna que lo activa, y inicial, cantidad (0 = uno solo en
     * esa columna), tipo}, ordenados por columna. Tipos: 0 Goomba, 1 Koopa, 2 Koopa
     * rojo que no se cae y 3 Koopa rojo con alas.
     */
    static final Stage[] ALL = {world11(), world12(), world13()};

    String name;
    String map;
    String bonusMap;
    /** Mapa al aire libre al que lleva el caño lateral del final; null si la bandera está en el mapa principal. */
    String exitMap;
    boolean underground;
    int[][] spawns;
    int checkpointCol;
    /** Caño que baja a la sala y caño por el que se vuelve. */
    int bonusPipeCol;
    int returnPipeCol;
    int hiddenBlockCol;
    int hiddenBlockRow;
    /** Caño por el que se sale al mapa de afuera. */
    int exitPipeCol;
    /**
     * Caños que llevan a otro mundo: columna de cada uno y nombre del mundo. Si ese
     * mundo todavía no está en ALL, el caño sale afuera.
     */
    int[] warpCols = {};
    String[] warpStages = {};
    /** Plataformas móviles: {x en pixeles, 1 si empieza subiendo}. */
    int[][] platforms = {};
    int flagCol;
    int castleCol;

    private Stage() {
    }

    /** Mundo al que lleva el caño de esa columna, o null si es un caño común. */
    String warpAt(int col) {
        for (int i = 0; i < warpCols.length; i++) {
            if (warpCols[i] == col) {
                return warpStages[i];
            }
        }
        return null;
    }

    /** Posición en ALL, o -1 si ese mundo todavía no existe. */
    static int indexOf(String name) {
        for (int i = 0; i < ALL.length; i++) {
            if (ALL[i].name.equals(name)) {
                return i;
            }
        }
        return -1;
    }

    private static Stage world11() {
        Stage stage = new Stage();
        stage.name = "1-1";
        stage.map = "/res/map01.txt";
        stage.bonusMap = "/res/map01_bonus.txt";
        stage.spawns = new int[][] {
            {22, 0xb8, 0, 0}, {40, 0xb8, 0, 0}, {54, 0xb8, 2, 0}, {80, 0x38, 0, 0}, {82, 0x38, 0, 0},
            {100, 0xb8, 2, 0}, {107, 0xb8, 0, 1}, {117, 0xb8, 2, 0}, {127, 0xb8, 2, 0}, {131, 0xb8, 2, 0},
            {177, 0xb8, 2, 0},
        };
        stage.checkpointCol = 80;
        stage.bonusPipeCol = 57;
        stage.returnPipeCol = 163;
        stage.hiddenBlockCol = 64;
        stage.hiddenBlockRow = 8;
        stage.flagCol = 198;
        stage.castleCol = 202;
        return stage;
    }

    private static Stage world12() {
        Stage stage = new Stage();
        stage.name = "1-2";
        stage.map = "/res/map02.txt";
        stage.bonusMap = "/res/map02_bonus.txt";
        stage.exitMap = "/res/map02_exit.txt";
        stage.underground = true;
        stage.spawns = new int[][] {
            {16, 0xb8, 0, 0}, {36, 0xb8, 0, 0}, {38, 0xb8, 0, 0}, {48, 0xb8, 0, 1}, {60, 0xb8, 0, 0},
            {62, 0xb8, 0, 0}, {70, 0xb8, 0, 1}, {79, 0x78, 0, 0}, {90, 0xb8, 0, 0}, {92, 0xb8, 0, 0},
            {99, 0xb8, 0, 0}, {101, 0xb8, 0, 0}, {107, 0xb8, 0, 0}, {113, 0xb8, 0, 1}, {119, 0xb8, 0, 0},
            {130, 0xb8, 0, 0}, {150, 0xb8, 0, 1},
        };
        stage.checkpointCol = 92;
        stage.bonusPipeCol = 103;
        stage.returnPipeCol = 115;
        stage.hiddenBlockCol = 97;
        stage.hiddenBlockRow = 9;
        stage.exitPipeCol = 5;
        stage.warpCols = new int[] {178, 182, 186};
        stage.warpStages = new String[] {"4-1", "3-1", "2-1"};
        stage.platforms = new int[][] {{2212, 1}, {2268, 0}, {2452, 1}, {2508, 0}};
        stage.flagCol = 24;
        stage.castleCol = 29;
        return stage;
    }

    private static Stage world13() {
        Stage stage = new Stage();
        stage.name = "1-3";
        stage.map = "/res/map03.txt";
        stage.spawns = new int[][] {
            {29, 0x78, 0, 2}, {44, 0x28, 0, 2}, {48, 0x40, 0, 3}, {62, 0xb8, 0, 2}, {74, 0x40, 0, 3},
            {79, 0x48, 0, 2}, {102, 0x40, 0, 3}, {107, 0x58, 0, 2}, {111, 0x58, 0, 0}, {124, 0x78, 0, 2},
            {127, 0x40, 0, 3}, {136, 0xb8, 0, 0}, {147, 0xb8, 0, 0}, {149, 0xb8, 0, 0},
        };
        stage.checkpointCol = 64;
        stage.platforms = new int[][] {{1320, 1}, {1440, 0}};
        stage.flagCol = 152;
        stage.castleCol = 156;
        return stage;
    }
}
