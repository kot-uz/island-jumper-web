import { Vec2 } from '../util/Vec2';

export class PhysicsBody {
  readonly position = new Vec2();
  readonly velocity = new Vec2();
  isGrounded = false;
  width = 0;
  height = 0;

  update(dt: number, gravity: number): void {
    if (!this.isGrounded) this.velocity.y += gravity * dt;
    this.position.x += this.velocity.x * dt;
    this.position.y += this.velocity.y * dt;
  }
}
