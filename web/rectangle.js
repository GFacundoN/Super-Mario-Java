export class Rectangle {
    constructor(x, y, width, height) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
    }

    intersects(other) {
        return this.x < other.x + other.width && other.x < this.x + this.width
            && this.y < other.y + other.height && other.y < this.y + this.height;
    }
}
