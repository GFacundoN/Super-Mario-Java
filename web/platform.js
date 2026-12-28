/** Plataforma que sube y baja sobre un pozo y lleva a Mario encima. */
export class Platform {
    static WIDTH = 48;
    static HEIGHT = 8;
    static TOP = 56;
    static BOTTOM = 200;
    static LANDING = 7;

    constructor(x, rising) {
        this.x = x;
        this.y = rising ? Platform.BOTTOM : Platform.TOP;
        this.direction = rising ? -1 : 1;
    }

    getY() {
        return this.y;
    }

    update() {
        this.y += this.direction;
        if (this.y <= Platform.TOP || this.y >= Platform.BOTTOM) {
            this.direction = -this.direction;
        }
    }

    holds(feetLeft, feetRight, feetY) {
        return feetRight >= this.x && feetLeft < this.x + Platform.WIDTH
            && feetY >= this.y - 2 && feetY <= this.y + Platform.LANDING;
    }

    draw(ctx, cameraX) {
        const left = this.x - cameraX;
        ctx.fillStyle = '#c84c0c';
        ctx.fillRect(left, this.y, Platform.WIDTH, Platform.HEIGHT);
        ctx.fillStyle = '#fcbcb0';
        ctx.fillRect(left, this.y, Platform.WIDTH, 2);
        ctx.fillStyle = '#000000';
        for (let i = 3; i < Platform.WIDTH; i += 8) {
            ctx.fillRect(left + i, this.y + 4, 2, 2);
        }
    }
}
