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

let ls: Storage | null;

try {
  // We need to catch this because Chrome might be throwing a security error.
  ls = window.localStorage;
} catch {
  ls = null;
}

/** Safe `window.localStorage` wrapper that falls back to an in-memory map if access throws. */
export const localStorage: Storage | Record<string, string | number> = ls || {};
