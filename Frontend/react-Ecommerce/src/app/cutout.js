// Takes the white background off product photos in the browser, so any product can stand on a colour.
// A photo without a white background is left whole and marked `framed`.
import { useEffect, useState } from 'react';
import { photo } from './catalog';

const SIZE = 520;
const EDGE = 2; // pixels that get a soft edge

// The background is the white that touches the photo's border, plus real holes such as the inside of a ring.
// Returns the box around the product, or null when there is no white background.
export function removeWhite(data, width, height) {
  const total = width * height;
  const low = new Uint8Array(total);
  const white = new Uint8Array(total);
  for (let i = 0; i < total; i++) {
    const [r, g, b, a] = [data[i * 4], data[i * 4 + 1], data[i * 4 + 2], data[i * 4 + 3]];
    low[i] = Math.min(r, g, b);
    white[i] = a < 10 || (low[i] >= 246 && Math.max(r, g, b) - low[i] <= 8) ? 1 : 0;
  }
  const corners = [0, width - 1, total - width, total - 1].filter((i) => white[i]).length;
  if (corners < 3) return null;

  // Only white with white all around it lets the fill through, so it cannot leak in by a gap in a thin outline
  const open = new Uint8Array(total);
  for (let i = 0; i < total; i++) {
    const x = i % width;
    open[i] = white[i] && (x === 0 || white[i - 1]) && (x === width - 1 || white[i + 1]) && (i < width || white[i - width]) && (i >= total - width || white[i + width]) ? 1 : 0;
  }
  const region = new Int32Array(total); // 0 = product, 1 = background, 2 and up = enclosed white
  const fill = (start, id) => {
    const found = [start];
    region[start] = id;
    for (let at = 0; at < found.length; at++) {
      const i = found[at];
      if (!open[i]) continue;
      const x = i % width;
      for (const next of [x > 0 ? i - 1 : -1, x < width - 1 ? i + 1 : -1, i - width, i + width]) {
        if (next >= 0 && next < total && white[next] && !region[next]) {
          region[next] = id;
          found.push(next);
        }
      }
    }
    return found;
  };
  for (let x = 0; x < width; x++) for (const i of [x, total - width + x]) if (open[i] && !region[i]) fill(i, 1);
  for (let y = 0; y < height; y++) for (const i of [y * width, y * width + width - 1]) if (open[i] && !region[i]) fill(i, 1);

  const reach = Math.round(Math.max(width, height) * 0.022);
  const isHole = (pixels) => {
    if (pixels.length < total * 0.008) return false;
    let [left, right, top, bottom, pure, rim, thin] = [width, 0, height, 0, 0, 0, 0];
    const id = region[pixels[0]];
    for (const i of pixels) {
      const x = i % width;
      const y = (i - x) / width;
      left = Math.min(left, x); right = Math.max(right, x);
      top = Math.min(top, y); bottom = Math.max(bottom, y);
      if (low[i] >= 254) pure += 1;
      if (region[i - 1] === id && region[i + 1] === id && region[i - width] === id && region[i + width] === id) continue;
      rim += 1;
      for (let step = 2; step <= reach; step++) {
        if ((x >= step && region[i - step] === 1) || (x + step < width && region[i + step] === 1) || region[i - step * width] === 1 || region[i + step * width] === 1) {
          thin += 1;
          break;
        }
      }
    }
    // A label or a screen fills its box, and a white product has only a thin outline around it
    const boxy = pixels.length / ((right - left + 1) * (bottom - top + 1)) > 0.82;
    return pure / pixels.length > 0.5 && !boxy && thin / rim < 0.15;
  };
  let id = 1;
  const holes = [];
  for (let i = 0; i < total; i++) {
    if (open[i] && !region[i]) {
      id += 1;
      const pixels = fill(i, id);
      if (isHole(pixels)) holes.push(pixels);
    }
  }
  holes.forEach((pixels) => pixels.forEach((i) => { region[i] = 1; }));

  // Soft edges: pixels next to the background are a mix of product and white, so the white is taken out again
  const rows = new Int32Array(height);
  const columns = new Int32Array(width);
  for (let i = 0; i < total; i++) {
    const x = i % width;
    const y = (i - x) / width;
    if (region[i] === 1) {
      data[i * 4 + 3] = 0;
      continue;
    }
    let near = false;
    let darkest = 255;
    for (let dy = -EDGE; dy <= EDGE; dy++) {
      for (let dx = -EDGE; dx <= EDGE; dx++) {
        if (x + dx < 0 || x + dx >= width || y + dy < 0 || y + dy >= height) continue;
        const n = i + dy * width + dx;
        if (region[n] === 1) near = true;
        else darkest = Math.min(darkest, low[n]);
      }
    }
    let alpha = 1;
    if (near) {
      alpha = darkest > 215 ? 0.85 : Math.min(1, (255 - low[i]) / (255 - darkest));
      if (alpha < 0.95 && darkest <= 215) {
        for (let c = 0; c < 3; c++) data[i * 4 + c] = Math.max(0, (data[i * 4 + c] - 255 * (1 - alpha)) / Math.max(alpha, 0.05));
      }
      data[i * 4 + 3] = Math.round(data[i * 4 + 3] * alpha);
    }
    if (alpha > 0.4) {
      rows[y] += 1;
      columns[x] += 1;
    }
  }
  const first = (list) => list.findIndex((count) => count > 2);
  const last = (list) => list.length - 1 - first([...list].reverse());
  if (first(rows) < 0 || first(columns) < 0) return null;
  const [left, top] = [first(columns), first(rows)];
  return { left, top, width: last(columns) - left + 1, height: last(rows) - top + 1 };
}

const load = (src) =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });

async function cut(url, size) {
  const src = photo(url, size);
  if (!src) return { framed: true, ratio: 1 };
  let image;
  try {
    image = await load(src);
  } catch {
    return { src, framed: true, ratio: 1 };
  }
  const whole = { src, framed: true, ratio: image.naturalWidth / image.naturalHeight };
  try {
    const scale = Math.min(1, size / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(image.naturalWidth * scale);
    canvas.height = Math.round(image.naturalHeight * scale);
    const context = canvas.getContext('2d', { willReadFrequently: true });
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
    const box = removeWhite(pixels.data, canvas.width, canvas.height);
    if (!box) return whole;
    canvas.width = box.width;
    canvas.height = box.height;
    context.putImageData(pixels, -box.left, -box.top);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.9));
    return { src: URL.createObjectURL(blob), framed: false, ratio: box.width / box.height };
  } catch {
    return whole;
  }
}

const cuts = new Map(); // each photo is cut once per visit

const getCut = (url, size) => {
  const key = `${size} ${url}`;
  if (!cuts.has(key)) cuts.set(key, cut(url, size));
  return cuts.get(key);
};

// { url: { src, ratio, framed } } once every photo is ready, null before that
export function useCutouts(urls, size = SIZE) {
  const key = JSON.stringify([...new Set(urls)]);
  const [ready, setReady] = useState({ key: null });
  useEffect(() => {
    let current = true;
    const list = JSON.parse(key);
    Promise.all(list.map((url) => getCut(url, size))).then((results) => {
      if (current) setReady({ key, photos: Object.fromEntries(list.map((url, index) => [url, results[index]])) });
    });
    return () => {
      current = false;
    };
  }, [key, size]);
  return ready.key === key ? ready.photos : null;
}
