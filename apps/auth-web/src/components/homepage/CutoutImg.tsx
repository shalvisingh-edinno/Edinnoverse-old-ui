'use client';

import { forwardRef, useEffect, useState, type ImgHTMLAttributes } from 'react';
import { motion } from 'framer-motion';

/** Near-white / near-black thresholds for edge flood-fill backdrop removal. */
const WHITE_MIN = 242;
const BLACK_MAX = 16;
const CACHE_VERSION = 'v2-bw';

function removeEdgeStudioBackground(source: HTMLImageElement): string {
  const canvas = document.createElement('canvas');
  const width = source.naturalWidth || source.width;
  const height = source.naturalHeight || source.height;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return source.src;

  ctx.drawImage(source, 0, 0);
  const image = ctx.getImageData(0, 0, width, height);
  const { data } = image;
  const visited = new Uint8Array(width * height);
  const queue: number[] = [];

  const isBg = (pi: number) => {
    const r = data[pi];
    const g = data[pi + 1];
    const b = data[pi + 2];
    const white = r >= WHITE_MIN && g >= WHITE_MIN && b >= WHITE_MIN;
    const black = r <= BLACK_MAX && g <= BLACK_MAX && b <= BLACK_MAX;
    return white || black;
  };

  const tryAdd = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const idx = y * width + x;
    if (visited[idx]) return;
    const pi = idx * 4;
    if (!isBg(pi)) return;
    visited[idx] = 1;
    queue.push(idx);
  };

  for (let x = 0; x < width; x++) {
    tryAdd(x, 0);
    tryAdd(x, height - 1);
  }
  for (let y = 0; y < height; y++) {
    tryAdd(0, y);
    tryAdd(width - 1, y);
  }

  while (queue.length) {
    const idx = queue.pop()!;
    const x = idx % width;
    const y = (idx / width) | 0;
    data[idx * 4 + 3] = 0;
    tryAdd(x + 1, y);
    tryAdd(x - 1, y);
    tryAdd(x, y + 1);
    tryAdd(x, y - 1);
  }

  // Clear near-bg fringe touching already-cleared pixels (soft studio shadow / AA)
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = y * width + x;
      const pi = idx * 4;
      if (data[pi + 3] === 0 || !isBg(pi)) continue;
      const neighbors = [
        ((y + 1) * width + x) * 4 + 3,
        ((y - 1) * width + x) * 4 + 3,
        (y * width + x + 1) * 4 + 3,
        (y * width + x - 1) * 4 + 3,
      ];
      if (neighbors.some((a) => data[a] === 0)) data[pi + 3] = 0;
    }
  }

  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL('image/png');
}

const cutoutCache = new Map<string, string>();

type Props = ImgHTMLAttributes<HTMLImageElement> & {
  src: string;
};

function cacheKey(src: string) {
  return `${CACHE_VERSION}:${src}`;
}

/** Renders a PNG with edge-connected white/black studio backdrop removed. */
export const CutoutImg = forwardRef<HTMLImageElement, Props>(function CutoutImg(
  { src, alt = '', className, style, ...rest },
  ref,
) {
  const key = cacheKey(src);
  const [out, setOut] = useState(() => cutoutCache.get(key) ?? src);

  useEffect(() => {
    const cached = cutoutCache.get(key);
    if (cached) {
      setOut(cached);
      return;
    }

    let cancelled = false;
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      try {
        const url = removeEdgeStudioBackground(img);
        cutoutCache.set(key, url);
        if (!cancelled) setOut(url);
      } catch {
        if (!cancelled) setOut(src);
      }
    };
    img.onerror = () => {
      if (!cancelled) setOut(src);
    };
    img.src = src;

    return () => {
      cancelled = true;
    };
  }, [src, key]);

  return <img ref={ref} src={out} alt={alt} className={className} style={style} {...rest} />;
});

export const MotionCutoutImg = motion.create(CutoutImg);
