import { PhysicsBody } from '../physics/PhysicsBody';
import { Constants } from '../util/Constants';
import type { Platform } from './Platform';

export type PlayerState = 'idle' | 'charging' | 'jumping' | 'falling';

export class Player {
  readonly body = new PhysicsBody();
  state: PlayerState = 'idle';

  constructor() {
    this.body.width = Constants.PLAYER_SIZE;
    this.body.height = Constants.PLAYER_SIZE;
  }

  update(dt: number): void {
    this.body.update(dt, Constants.GRAVITY);
  }

  landOn(platform: Platform): void {
    this.body.position.y = platform.body.position.y - this.body.height;
    this.body.velocity.set(0, 0);
    this.body.isGrounded = true;
    this.state = 'idle';
  }
}
