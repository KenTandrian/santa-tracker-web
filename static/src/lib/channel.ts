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

export const withinFrame: boolean = Boolean(window.parent && window.parent != window);

/**
 * Establishes a MessageChannel with the parent frame.
 *
 * @param callback invoked when data is received from the parent frame
 * @return function to send data across the channel (no-op if not in a frame)
 */
export function parent<In = unknown, Out = unknown>(
  callback: (data: In) => void,
): (data: Out) => void {
  if (!withinFrame) {
    return () => {};  // literally do nothing
  }

  const {port1, port2} = new MessageChannel();
  window.parent.postMessage(port2, '*', [port2]);
  port1.onmessage = (ev) => callback(ev.data);
  return port1.postMessage.bind(port1);
}
