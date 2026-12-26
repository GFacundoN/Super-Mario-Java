/** Botones que se leen una vez por cuadro. */
export class Input {
    static NONE = new Input(false, false, false, false, false, false);
    static WALK_RIGHT = new Input(false, true, false, false, false, false);
    static HOLD_DOWN = new Input(false, false, false, true, false, false);

    constructor(left, right, up, down, jump, run) {
        this.left = left && !right;
        this.right = right && !left;
        this.up = up && !down;
        this.down = down && !up;
        this.jump = jump;
        this.run = run;
    }

    /** 1 derecha, 2 izquierda, 0 nada. */
    direction() {
        return this.right ? 1 : this.left ? 2 : 0;
    }

    anyButJump() {
        return this.left || this.right || this.up || this.down || this.run;
    }
}
