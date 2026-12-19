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

/**
 * Remaining countdown time broken down into individual units.
 */
export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  /** Number of significant units to display (4 if days > 0, down to 0 when finished). */
  count: number;
}

/**
 * Formats a duration in milliseconds into a compact string (e.g. `1d2h3m4s`).
 * 
 * @param ms duration in milliseconds
 * @return formatted duration string
 */
export function formatDuration(ms: number): string {
  let prefix = '';
  if (ms < 0) {
    prefix = '-';
    ms = -ms;
  }

  const sec = ~~(ms / 1000);
  const min = ~~(sec / 60);
  const hours = ~~(min / 60);
  const days = ~~(hours / 24);

  let out = `${~~(sec - min*60)}s`;
  if (min === 0) {
    return prefix + out;
  }

  out = `${~~(min - hours*60)}m` + out;
  if (hours === 0) {
    return prefix + out;
  }

  out = `${~~(hours - days*24)}h` + out;
  if (days === 0) {
    return prefix + out;
  }

  return `${prefix}${~~days}d${out}`;
}


/**
 * Splits a countdown (in ms) into days, hours, minutes, and seconds, rounding up to whole seconds
 * so the final second stays shown until zero. Does not return -ve numbers.
 *
 * @param ms countdown in milliseconds
 * @return remaining countdown split into days, hours, minutes, seconds, and unit count
 */
export function countdownSplit(ms: number): CountdownParts {
  const totalSeconds = Math.ceil(Math.max(0, ms || 0) / 1000);
  const seconds = totalSeconds % 60;
  const totalMinutes = (totalSeconds - seconds) / 60;
  const minutes = totalMinutes % 60;
  const totalHours = (totalMinutes - minutes) / 60;
  const hours = totalHours % 24;
  const days = (totalHours - hours) / 24;

  let count = 0;
  if (days) {
    count = 4;
  } else if (hours) {
    count = 3;
  } else if (minutes) {
    count = 2;
  } else if (seconds) {
    count = 1;
  }

  return {
    days,
    hours,
    minutes,
    seconds,
    count,
  };
}