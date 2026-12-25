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
 * @fileoverview Provides Firebase Remote config. This has side-effects.
 *
 * This should only run on the prod domain. This assumes that "firebase" is a global already
 * available in the global scope.
 */

import {frame} from '../lib/promises.js';
import {localStorage} from '../storage.js';

/** Callback notified whenever Remote Config or the local calendar date changes. */
export type ConfigListener = (nonce: object) => void;

/** Subset of Firebase Remote Config flags used by the tracker. */
export interface TrackerFlags {
  routeUrl: string;
  showTracker: boolean;
  showPostcards: boolean;
  useGeoIP: boolean;
  routeJitter: number;
}

/** Snapshot entry describing a route's lock state and whether it is a video route. */
export interface RouteSnapshotEntry {
  locked: number | undefined;
  video: boolean;
}

interface MemoizedConfig {
  videos: readonly string[];
  sceneLock: Readonly<Record<string, number>>;
  sceneRedirect: Readonly<Record<string, string>>;
  nav: readonly string[];
  featured: Readonly<Record<string, string>>;
}

const firebase = window.firebase;
const remoteConfig = firebase.remoteConfig();
const listeners = new Set<ConfigListener>();

const memoized: MemoizedConfig = {
  videos: [],
  sceneLock: {},
  sceneRedirect: {},
  nav: [],
  featured: {},
};

const isProd = (window.location.hostname === 'santatracker.google.com');
let isOutOfDate = false;


/**
 * Returns whether the site is out of date and needs a reload.
 *
 * @return true if a newer `upgradeToVersion` is active
 */
export function siteExpired(): boolean {
  return isOutOfDate;
}


function checkUpgrade(): void {
  const siteVersion = window.santaConfig.version;
  const upgradeToVersion = remoteConfig.getString('upgradeToVersion');
  if (!upgradeToVersion || upgradeToVersion < siteVersion) {
    isOutOfDate = false;
    delete localStorage['upgradeToVersion'];
    return;  // nothing to do
  }

  // otherwise, reload or complain
  console.warn('got out-of-date version, have', siteVersion, 'want', upgradeToVersion);
  if (!isProd || localStorage['upgradeToVersion'] === upgradeToVersion) {
    gtag('event', 'site', {action: 'upgrade-warn', label: upgradeToVersion});
    isOutOfDate = true;
    notifyListeners();
  } else {
    gtag('event', 'site', {action: 'upgrade-attempt', label: upgradeToVersion});
    localStorage['upgradeToVersion'] = upgradeToVersion;
    window.location.href = window.location.href;
  }
}
checkUpgrade();
window._check = checkUpgrade;


function refreshMemoized(): void {
  for (const key of Object.keys(memoized) as (keyof MemoizedConfig)[]) {
    let cand: unknown;
    try {
      cand = JSON.parse(remoteConfig.getString(key));
    } catch {
      continue;  // do nothing
    }
    (memoized as unknown as Record<keyof MemoizedConfig, unknown>)[key] = Object.freeze(cand);
  }
}
refreshMemoized();


function exponentialDelay(range: number, failures = 0): number {
  return Math.pow(1.0 + (range * Math.random()), failures + 1) - (range / 2);
}

/*
 * Queues up a refresh every 'refreshEvery' time.
 */
(function() {
  let failedRefreshCount = 0;
  let refreshTimeout = 0;

  async function runRefresh(): Promise<void> {
    try {
      await refresh();
      failedRefreshCount = 0;
    } catch (err) {
      ++failedRefreshCount;
      console.warn('failed to refresh Remote Config', err);
    }
    queueRefresh();
  }

  function queueRefresh(): void {
    // For sanity, ensure that refresh only happens every 60 seconds.
    const refreshEveryMinimum = 60;
    const seconds = Math.max(refreshEveryMinimum, remoteConfig.getNumber('refreshEvery') || 0);

    const delay = 1000 * seconds * exponentialDelay(0.2, failedRefreshCount);
    window.clearTimeout(refreshTimeout);

    // Values become "invalid" after half this time. This probably doesn't matter because we're not
    // triggering a fetch anywhere else?
    remoteConfig.settings.minimumFetchIntervalMillis = delay / 2;

    // Delay by ~seconds +/- 10%, but only enact a new fetch if the window is in the foreground.
    const localTimeout = window.setTimeout(() => {
      window.requestAnimationFrame(() => {
        if (localTimeout !== refreshTimeout) {
          return;  // preempted before rAF occurred
        }
        runRefresh();
      });
    }, delay);
    refreshTimeout = localTimeout;
  }

  queueRefresh();
})();


/**
 * Adds a listener to the config.
 *
 * @param callback listener invoked on config or date changes
 */
export function listen(callback: ConfigListener): void {
  listeners.add(callback);
}


/**
 * Removes a listener from the config.
 *
 * @param callback listener to remove
 */
export function remove(callback: ConfigListener): void {
  listeners.delete(callback);
}


/**
 * Notify all listeners that something has changed.
 */
function notifyListeners(): void {
  const nonce = {};
  listeners.forEach((listener) => {
    Promise.resolve().then(() => listener(nonce));
  });
}


/**
 * Notifies all listeners on local device date change. Useful for locking or unlocking scenes.
 */
(function() {
  let previousDate = (new Date()).toDateString();

  function checkDate(): void {
    // check every ~minute on rAF
    const next = 60 * 1000 * exponentialDelay(0.2);
    frame(next).then(checkDate);

    const currentDate = (new Date()).toDateString();
    if (currentDate !== previousDate) {
      previousDate = currentDate;
      notifyListeners();
    }
  }

  checkDate();
})();

/**
 * Performs a refresh of Remote Config. This might be a no-op if the values are yet to be marked
 * invalid.
 *
 * @param invalidateNow whether to invalidate all values immediately
 * @return map of all Remote Config values
 */
export async function refresh(
  invalidateNow = false,
): Promise<Record<string, FirebaseRemoteConfigValue>> {
  if (invalidateNow) {
    remoteConfig.settings.minimumFetchIntervalMillis = 0;
  }

  await remoteConfig.fetchAndActivate();
  refreshMemoized();
  checkUpgrade();

  // nb. It's not clear RC tells us if it changes or not. Just notify everyone anyway.
  notifyListeners();

  return values();
}


/**
 * Returns all current Remote Config values.
 *
 * @return map of Remote Config keys to their values
 */
export function values(): Record<string, FirebaseRemoteConfigValue> {
  return remoteConfig.getAll();
}


/**
 * Returns whether the site should switch off and load an error page.
 *
 * @return true if `switchOff` is enabled in Remote Config
 */
export function switchOff(): boolean {
  return remoteConfig.getBoolean('switchOff');
}


/**
 * Returns today's featured route during December, or `null` outside December.
 *
 * @return featured route name, or `null`
 */
export function featuredRoute(): string | null {
  const today = new Date();
  if (today.getMonth() !== 11) {
    return null;
  }
  return memoized.featured[`${today.getDate()}`] || null;
}


/**
 * Returns miscellaneous tracker flags from Firebase Remote Config.
 *
 * @return tracker flag values
 */
export function trackerFlags(): TrackerFlags {
  return {
    routeUrl: remoteConfig.getString('routeUrl'),
    showTracker: remoteConfig.getBoolean('showTracker'),
    showPostcards: remoteConfig.getBoolean('showPostcards'),
    useGeoIP: remoteConfig.getBoolean('useGeoIP'),
    routeJitter: remoteConfig.getNumber('routeJitter'),
  };
}


/**
 * Returns the featured `loudCard` identifier.
 *
 * @return loudCard value from Remote Config
 */
export function loudCard(): string {
  return remoteConfig.getString('loudCard');
}


/**
 * Resolves the scene name to serve for the given route.
 *
 * @param route route to check
 * @param fallback whether we are in fallback mode
 * @return scene name to serve, or `null` if locked in prod
 */
export function sceneForRoute(route: string | null | undefined, fallback: boolean): string | null {
  if (!route || route === 'index') {
    return indexScene(fallback);
  }

  // Actually lock scenes in prod.
  if (isLocked(route)) {
    if (isProd) {
      return null;
    }
    console.debug('failing open for scene locked in prod', route);
  }

  const v = videos();
  if (v.indexOf(route) !== -1) {
    return 'video';
  }
  return route;
}


/**
 * Returns a redirect target for the given route, if configured.
 *
 * @param route route to redirect
 * @return updated route, or `undefined` if no redirect applies
 */
export function redirectRoute(route: string): string | undefined {
  if (route in memoized.sceneRedirect) {
    return memoized.sceneRedirect[route];
  }
  if (route === 'index') {
    return '';
  }
  return undefined;
}


/**
 * Returns configured video route IDs.
 *
 * @return video IDs
 */
export function videos(): readonly string[] {
  return memoized.videos;
}


/**
 * Returns configured nav bar scene IDs.
 *
 * @return nav bar scene contents
 */
export function nav(): readonly string[] {
  return memoized.nav;
}


/**
 * Checks whether the given route is currently locked.
 *
 * @param route route to check
 * @return true if locked
 */
export function isLocked(route: string): boolean {
  const {sceneLock} = memoized;

  if (!(route in sceneLock)) {
    return false;
  }

  const value = sceneLock[route];
  if (!value) {
    return true;  // always locked
  }
  const today = new Date();
  if (today.getMonth() === 10) {
    return true;  // locked throughout Nov
  } else if (today.getMonth() !== 11) {
    return false;  // nothing locked outside Nov-Dec
  }
  return value > today.getDate();
}


/**
 * Builds a snapshot of all configured locked routes and video routes.
 *
 * @return map of route names to lock/video metadata
 */
export function routesSnapshot(): Record<string, RouteSnapshotEntry> {
  const {sceneLock, videos} = memoized;
  const out: Record<string, RouteSnapshotEntry> = {};
  for (const route in sceneLock) {
    out[route] = {
      locked: lockedTo(route),
      video: false,
    };
  }
  videos.forEach((video) => {
    if (!(video in out)) {
      out[video] = {
        locked: undefined,
        video: true,
      };
    } else {
      out[video].video = true;
    }
  });
  return out;
}


/**
 * Returns the December day a route is locked until (0 for always locked), or `undefined` if unlocked.
 *
 * @param route route to inspect
 * @return date within December locked until (0 for always), or `undefined`
 */
export function lockedTo(route: string): number | undefined {
  if (!isLocked(route)) {
    return undefined;
  }

  const {sceneLock} = memoized;
  return sceneLock[route];
}


/**
 * Returns the scene to show for `"/"` or `"index"`.
 *
 * @param fallback whether to show the fallback codebase
 * @return index scene name
 */
export function indexScene(fallback: boolean): string {
  return remoteConfig.getString(fallback ? 'fallbackIndexScene' : 'indexScene') || 'index';
}
