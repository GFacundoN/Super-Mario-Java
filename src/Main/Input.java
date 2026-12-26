package Main;

/** Botones que se leen una vez por cuadro. */
public class Input {

    public static final Input NONE = new Input(false, false, false, false, false, false);
    public static final Input WALK_RIGHT = new Input(false, true, false, false, false, false);
    public static final Input HOLD_DOWN = new Input(false, false, false, true, false, false);

    public final boolean left, right, up, down, jump, run;

    public Input(boolean left, boolean right, boolean up, boolean down, boolean jump, boolean run) {
        this.left = left && !right;
        this.right = right && !left;
        this.up = up && !down;
        this.down = down && !up;
        this.jump = jump;
        this.run = run;
    }

    /** 1 derecha, 2 izquierda, 0 nada. */
    public int direction() {
        return right ? 1 : left ? 2 : 0;
    }

    public boolean anyButJump() {
        return left || right || up || down || run;
    }
}
