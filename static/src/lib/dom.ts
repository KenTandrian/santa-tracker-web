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
 * Finds the outermost `<a>` element with an `href` along an event's composed path
 * (works across shadow DOM boundaries where `closest()` does not).
 *
 * @param ev DOM event to inspect
 * @return matching anchor element, or `null` if none found
 */
export function findClosestLink(ev: Event): HTMLAnchorElement | null {
  // can't use closest() when shadow DOM is involved
  const path = ev.composedPath();
  path.reverse();
  for (const cand of path) {
    if (cand instanceof HTMLAnchorElement && cand.href) {
      return cand;
    }
  }
  return null;
}

/**
 * Extracts a URL from a primary-button click event on a link.
 *
 * @param ev click event to inspect
 * @return parsed URL of the clicked link, or `null` if ignored or not on a link
 */
export function urlFromClickEvent(ev: MouseEvent): URL | null {
  if (ev.ctrlKey || ev.metaKey || ev.which > 1) {
    return null;  // ignore event while buttons are pressed
  }

  const link = findClosestLink(ev);
  return link ? new URL(link.href) : null;
}
