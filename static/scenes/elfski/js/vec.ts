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

/**
 * @fileoverview Basic 2D vector methods.
 */

/** A 2D vector. */
export interface Vector {
  x: number;
  y: number;
}

/** Frozen zero vector `{x: 0, y: 0}`. */
export const zero: Readonly<Vector> = Object.freeze({x: 0, y: 0});

/**
 * Normalizes a vector in place.
 *
 * @param vec vector to normalize
 * @return the same vector, normalized
 */
function inlineUnitVec(vec: Vector): Vector {
  const dist = Math.sqrt(vec.x * vec.x + vec.y * vec.y);
  vec.x /= dist;
  vec.y /= dist;
  return vec;
}

/**
 * Returns a normalized copy of the given vector.
 *
 * @param vec vector to normalize
 * @return unit vector
 */
export function unitVec(vec: Vector): Vector {
  return inlineUnitVec({x: vec.x, y: vec.y});
}

/**
 * Returns the angle in radians between two unit vectors.
 *
 * @param vecA first unit vector
 * @param vecB second unit vector
 * @return angle in radians
 */
export function angleBetween(vecA: Vector, vecB: Vector): number {
  const dot = vecA.x * vecB.x + vecA.y * vecB.y;
  return Math.acos(dot);
}

/**
 * Adds two vectors.
 *
 * @param vecA first vector
 * @param vecB second vector
 * @return sum vector
 */
export function add(vecA: Vector, vecB: Vector): Vector {
  return {
    x: vecA.x + vecB.x,
    y: vecA.y + vecB.y,
  };
}

/**
 * Scales a vector by a scalar value.
 *
 * @param vec vector to scale
 * @param v scalar multiplier
 * @return scaled vector
 */
export function mult(vec: Vector, v: number): Vector {
  return {
    x: vec.x * v,
    y: vec.y * v,
  };
}

/**
 * Multiplies two vectors component-wise.
 *
 * @param vecA first vector
 * @param vecB second vector
 * @return component-wise product vector
 */
export function multVec(vecA: Vector, vecB: Vector): Vector {
  return {
    x: vecA.x * vecB.x,
    y: vecA.y * vecB.y,
  };
}

/**
 * Lerps between two vectors of any size.
 *
 * @param vecA start vector
 * @param vecB end vector
 * @param part interpolation factor
 * @return interpolated vector
 */
export function lerp(vecA: Vector, vecB: Vector, part: number): Vector {
  return {
    x: vecA.x + (vecB.x - vecA.x) * part,
    y: vecA.y + (vecB.y - vecA.y) * part,
  };
}

/**
 * Returns the distance between two vectors.
 *
 * @param vecA first vector
 * @param vecB second vector
 * @return Euclidean distance
 */
export function dist(vecA: Vector, vecB: Vector): number {
  const dx = vecA.x - vecB.x;
  const dy = vecA.y - vecB.y;
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Slerps between two unit vectors.
 *
 * @param vecA start unit vector
 * @param vecB end unit vector
 * @param part interpolation factor
 * @return spherically interpolated unit vector
 */
export function slerp(vecA: Vector, vecB: Vector, part: number): Vector {
  if (vecA.x === vecB.x && vecA.y === vecB.y) {
    return {x: vecA.x, y: vecA.y};  // make new object anyway
  }

  // assumes both are unit vectors
  const raw = vecA.x * vecB.x + vecA.y * vecB.y;
  const dot = Math.min(1, Math.max(-1, raw));  // clamp for sanity

  const theta_0 = Math.acos(dot);
  const theta = theta_0 * part;

  const vecC = inlineUnitVec({
    x: vecB.x - vecA.x * dot,
    y: vecB.y - vecA.y * dot,
  });

  const ctheta = Math.cos(theta);
  const stheta = Math.sin(theta);
  return {
    x: vecA.x * ctheta + vecC.x * stheta,
    y: vecA.y * ctheta + vecC.y * stheta,
  };
}
