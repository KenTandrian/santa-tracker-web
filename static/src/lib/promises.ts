/**
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *      http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */


/** A Promise paired with its external `resolve` callback. */
export interface Resolvable<T = void> {
  promise: Promise<T>;
  resolve: (value: T | PromiseLike<T>) => void;
}

/**
 * Returns a Promise that resolves after `requestAnimationFrame` with an optional delayed start.
 *
 * @param ms milliseconds to sleep before scheduling the animation frame (negative to skip delay)
 * @return promise resolving on the animation frame
 */
export function frame(ms = -1): Promise<void> {
  if (ms >= 0) {
    return new Promise((r) => {
      window.setTimeout(() => window.requestAnimationFrame(() => r()), ms);
    });
  }
  return new Promise((r) => window.requestAnimationFrame(() => r()));
}

/**
 * Returns a Promise that resolves after the given delay.
 *
 * @param ms delay in milliseconds
 * @return promise resolving after `ms` milliseconds
 */
export function timeout(ms: number): Promise<void> {
  return new Promise((r) => window.setTimeout(() => r(), ms));
}

async function wrap<Args extends unknown[], T>(
  fn: (...args: Args) => T | Promise<T>,
  args: Args,
): Promise<T> {
  return fn(...args);
}

/**
 * Wraps a function so repeated calls within the same animation frame are coalesced into a single
 * invocation using the latest arguments.
 *
 * @param method function to deduplicate over an animation frame
 * @return deduplicated async wrapper returning the result of the coalesced call
 */
export const dedup = <Args extends unknown[], T>(
  method: (...args: Args) => T | Promise<T>,
): ((...args: Args) => Promise<T>) => {
  let p: Promise<unknown> = Promise.resolve();
  let lastArguments: Args | undefined;

  return (...args: Args): Promise<T> => {
    if (lastArguments === undefined) {
      p = p.catch(() => null).then(() => frame()).then(() => {
        const localArguments = lastArguments!;
        lastArguments = undefined;
        return wrap(method, localArguments);
      });
    }

    lastArguments = args;
    return p as Promise<T>;
  };
};

/**
 * Creates a deferred Promise with an exposed `resolve` function.
 *
 * @return object containing the promise and its resolve callback
 */
export function resolvable<T = void>(): Resolvable<T> {
  let resolve!: (value: T | PromiseLike<T>) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return {promise, resolve};
}

/**
 * Creates a helper that races one or more promises against a shared timeout.
 *
 * @param delay timeout duration in milliseconds
 * @return function that races the given promises against the timeout
 */
export function timeoutRace(delay: number): <T>(...other: Promise<T>[]) => Promise<T | void> {
  const timeoutPromise = timeout(delay);

  return <T>(...other: Promise<T>[]): Promise<T | void> => {
    return Promise.race<T | void>([...other, timeoutPromise]);
  };
}
