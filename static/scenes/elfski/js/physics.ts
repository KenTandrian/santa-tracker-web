/*
 * Copyright 2017 Google Inc. All rights reserved.
 *
 * Licensed under the Apache License, Version 2.0 (the "License"); you may not
 * use this file except in compliance with the License. You may obtain a copy of
 * the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS, WITHOUT
 * WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied. See the
 * License for the specific language governing permissions and limitations under
 * the License.
 */

import type {Vector} from './vec.js';

const slerpRatio = 4;
const accelerationBar = 0.5;
const maximumSpeed = 0.66;
const stopBar = 0.75;  // angle at which we are trying to stop
const initialAngle = Math.PI / 2;

export class Character {
  private _speed: number;
  private _angle: number;
  private _line: number;

  constructor() {
    this._speed = 0;
    this._angle = initialAngle;
    this._line = 0;
  }

  /** Current speed. */
  get speed(): number {
    return this._speed;
  }

  /** Current speed as a fraction of maximum speed. */
  get speedRatio(): number {
    return this._speed / maximumSpeed;
  }

  /** Line width due to rotation. */
  get lineWidth(): number {
    return this._line;
  }

  /** Current heading angle in radians. */
  get angle(): number {
    return this._angle;
  }

  /** Unit direction vector for the current heading angle. */
  get angleVec(): Vector {
    return {x: Math.sin(this._angle), y: Math.cos(this._angle)};
  }

  /** Sets the heading angle in radians. */
  set angle(v: number) {
    this._angle = v;
  }

  /** Stops the character and snaps its angle to the side on crash. */
  crash(): void {
    this._speed = 0;
    this._angle = Math.sign(this._angle) * initialAngle;
  }

  /** Resets speed, angle, and line width to their initial values. */
  reset(): void {
    this._speed = 0;
    this._angle = initialAngle;
    this._line = 0;
  }

  /**
   * Advances character physics by one frame.
   *
   * @param delta elapsed time as a fraction of a second
   * @param targetAngle desired heading in radians (`0` is straight down / positive y-axis)
   * @return amount to move by
   */
  tick(delta: number, targetAngle?: number | null): Vector {
    if (typeof targetAngle === 'number' && Number.isFinite(targetAngle)) {
      // Clamp target angle at most being horizontal left or right 90 degrees.
      targetAngle = Math.min(Math.max(-Math.PI / 2, targetAngle), Math.PI / 2);

      // Adjust angle towards target based on speed.
      const by = slerpRatio * delta * (maximumSpeed * 2 - this._speed);
      this._angle = this._angle + by * (targetAngle - this._angle);

      this._line = Math.abs(targetAngle - this._angle);  // difference between player/goal
    } else {
      this._line = 0;  // character not changing direction
    }

    const angle = this.angle;
    let accel = Math.cos(angle) - accelerationBar;
    if (accel < 0) {
      accel = Math.tan(accel);
    }

    this._speed += accel * delta;
    if (this._speed < 0) {
      this._speed = 0;
    } else if (this._speed > maximumSpeed) {
      this._speed = maximumSpeed;
    }

    return {
      x: this._speed * Math.sin(angle) * delta,
      y: this._speed * Math.cos(angle) * delta,
    };
  }
}
