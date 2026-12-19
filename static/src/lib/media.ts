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


const safariCheckTime = 5000;
const safariCheckInterval = 250;

/** Supported DOM element types returned by {@link prepareAsset}. */
export type MediaAsset = HTMLImageElement | HTMLMediaElement;

/** Playback options for audio and video assets. */
export interface PrepareAssetOptions {
  loop?: boolean;
  autoplay?: boolean;
}

/** Result of {@link prepareAsset}, exposing the element and its readiness promise. */
export interface PreparedAsset {
  promise: Promise<MediaAsset>;
  asset: MediaAsset;
}

/**
 * Creates and starts loading an image, audio, or video element based on its file extension.
 *
 * @param src asset URL to load
 * @param options optional playback settings for audio/video assets
 * @return the created DOM element and a promise that resolves when it is ready
 */
export function prepareAsset(src: string, options?: PrepareAssetOptions): PreparedAsset {
  const extMatch = /(\.\w+)(|\?.*)$/.exec(src);
  const ext = (extMatch && extMatch[1]) || null;

  const resolvedOptions = Object.assign({
    loop: (ext === '.mp4'),
    autoplay: true,
  }, options);

  let asset!: MediaAsset;
  const promise = new Promise<MediaAsset>((resolve, reject) => {
    switch (ext) {
      case '.mp4': {
        const video = document.createElement('video');
        video.loop = resolvedOptions.loop;
        video.autoplay = resolvedOptions.autoplay;
        video.muted = true;

        // Safari doesn't reliably generate any events on video tags: load or video, without user
        // interaction.
        if (navigator.vendor.startsWith('Apple')) {
          let checks = Math.ceil(safariCheckTime / safariCheckInterval);
          const interval = window.setInterval(() => {
            if (--checks <= 0) {
              window.clearInterval(interval);
            }
            if (video.error) {
              reject(video.error);
            } else if (isFinite(video.duration) && video.duration) {
              resolve(video);
            } else if (checks <= 0) {
              reject(new Error('Safari timeout'));
            }
          }, safariCheckInterval);
        }

        video.addEventListener('canplaythrough', () => resolve(video));
        asset = video;
        break;
      }

      case '.mp3':
      case '.ogg': {
        const audio = document.createElement('audio');
        audio.loop = resolvedOptions.loop;
        audio.autoplay = resolvedOptions.autoplay;
        audio.addEventListener('canplaythrough', () => resolve(audio));
        asset = audio;
        break;
      }

      default: {
        const img = document.createElement('img');
        img.addEventListener('load', () => resolve(img));
        asset = img;
        break;
      }
    }

    asset.addEventListener('error', reject);
    asset.src = src;
  });

  return {promise, asset};
}
