"use client";

import { useEffect, useRef } from "react";
import styles from "./dot-matrix-hands.module.css";

const HAND_SHEET = "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261030_025250_100df7b8-31fd-4614-aa4a-c1b7d5b6b273.png&w=1600&q=85";
const SOURCE_RECTS = {
  LA: [0, 0.06, 0.47, 0.4],
  RA: [0.53, 0.06, 0.47, 0.4],
  LB: [0, 0.55, 0.47, 0.4],
  RB: [0.53, 0.55, 0.47, 0.4],
} as const;
const LEVELS = [0, 0.26, 0.52, 0.78, 1];
const LOOP = 20;

declare global {
  interface Window {
    __render?: (time: number) => void;
  }
}

function fract(value: number) {
  return value - Math.floor(value);
}

function hash(a: number, b: number) {
  return fract(Math.sin(a * 127.1 + b * 311.7) * 43758.5453);
}

function smooth(from: number, to: number, value: number) {
  const amount = Math.max(0, Math.min(1, (value - from) / (to - from)));
  return amount * amount * (3 - 2 * amount);
}

function mixAt(time: number, on: number, off: number, duration: number) {
  return smooth(on, on + duration, time) * (1 - smooth(off, off + duration, time));
}

function makeTile(image: HTMLImageElement, rect: readonly number[]) {
  const sourceX = rect[0] * image.naturalWidth;
  const sourceY = rect[1] * image.naturalHeight;
  const sourceWidth = rect[2] * image.naturalWidth;
  const sourceHeight = rect[3] * image.naturalHeight;
  const tile = document.createElement("canvas");
  tile.width = 420;
  tile.height = Math.round(tile.width * sourceHeight / sourceWidth);
  const context = tile.getContext("2d");
  if (!context) return tile;
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.fillStyle = "#fff";
  context.fillRect(0, 0, tile.width, tile.height);
  context.drawImage(image, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, tile.width, tile.height);
  return tile;
}

export function DotMatrixHands() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const visibleCanvas = canvasRef.current;
    const visibleContext = visibleCanvas?.getContext("2d");
    if (!visibleCanvas || !visibleContext) return;

    const image = new Image();
    image.crossOrigin = "anonymous";
    image.decoding = "async";
    image.src = HAND_SHEET;

    let frame = 0;
    let disposed = false;
    let width = 0;
    let height = 0;
    let pixelRatio = 1;
    let columns = 0;
    let rows = 0;
    let step = 7;
    let rowStep = 14;
    let radius = 3.2;
    let seeds: Float32Array = new Float32Array();
    let fieldA = document.createElement("canvas");
    let fieldB = document.createElement("canvas");
    let contextA: CanvasRenderingContext2D | null = null;
    let contextB: CanvasRenderingContext2D | null = null;
    let tiles: Record<keyof typeof SOURCE_RECTS, HTMLCanvasElement> | null = null;
    let startedAt = performance.now();
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const drawHand = (
      context: CanvasRenderingContext2D,
      tile: HTMLCanvasElement,
      x: number,
      centerY: number,
      handWidth: number,
      handHeight: number,
      angle: number,
      scale: number,
      pivot: number,
    ) => {
      context.save();
      context.translate(x + pivot, centerY);
      context.rotate(angle);
      context.scale(scale, scale);
      context.translate(-(x + pivot), -centerY);
      context.drawImage(tile, x, centerY - handHeight / 2, handWidth, handHeight);
      context.restore();
    };

    const resize = () => {
      const bounds = visibleCanvas.getBoundingClientRect();
      width = Math.max(1, bounds.width);
      height = Math.max(1, bounds.height);
      pixelRatio = Math.min(2, window.devicePixelRatio || 1);
      visibleCanvas.width = Math.round(width * pixelRatio);
      visibleCanvas.height = Math.round(height * pixelRatio);
      visibleContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      step = Math.max(5, width / 205);
      rowStep = step * 2.05;
      columns = Math.ceil(width / step);
      rows = Math.ceil(height / rowStep);
      radius = step * 0.46;
      fieldA.width = fieldB.width = columns;
      fieldA.height = fieldB.height = rows;
      contextA = fieldA.getContext("2d", { willReadFrequently: true });
      contextB = fieldB.getContext("2d", { willReadFrequently: true });
      seeds = new Float32Array(columns * rows);
      for (let j = 0; j < rows; j += 1) {
        for (let i = 0; i < columns; i += 1) {
          seeds[j * columns + i] = 0.55 * hash(i, j) + 0.45 * hash(j * 3.1, 7.7);
        }
      }
    };

    const render = (elapsed: number) => {
      if (!contextA || !contextB || !tiles || columns === 0 || rows === 0) return;
      const time = ((elapsed % LOOP) + LOOP) % LOOP;
      const angle = (Math.PI * 2 * time) / LOOP;
      const centerY = height * (height > width ? 0.66 : 0.54);
      const handWidth = width * (height > width ? 0.66 : 0.53);
      const handHeight = handWidth * ((0.4 * 1520) / (0.47 * 2688));
      const reach = (0.035 * Math.sin(angle) + 0.012 * Math.sin(2 * angle + 1.3)) * width;
      const rightReach = (0.035 * Math.sin(angle + Math.PI) + 0.012 * Math.sin(2 * angle + 1.3 + Math.PI)) * width;
      const leftScale = 1 + 0.07 * Math.sin(angle + 0.9);
      const rightScale = 1 + 0.07 * Math.sin(angle + 0.9 + Math.PI);
      const leftAngle = 0.045 * Math.sin(angle + 2.1);
      const rightAngle = -0.045 * Math.sin(angle + 2.1 + Math.PI);
      const leftX = reach - width * 0.045;
      const rightX = width - handWidth + width * 0.045 - rightReach;

      for (const context of [contextA, contextB]) {
        context.setTransform(1, 0, 0, 1, 0, 0);
        context.fillStyle = "#fff";
        context.fillRect(0, 0, columns, rows);
        context.setTransform(columns / width, 0, 0, rows / height, 0, 0);
      }

      drawHand(contextA, tiles.LA, leftX, centerY, handWidth, handHeight, leftAngle, leftScale, 0);
      drawHand(contextA, tiles.RA, rightX, centerY, handWidth, handHeight, rightAngle, rightScale, handWidth);
      drawHand(contextB, tiles.LB, leftX, centerY, handWidth, handHeight, leftAngle, leftScale, 0);
      drawHand(contextB, tiles.RB, rightX, centerY, handWidth, handHeight, rightAngle, rightScale, handWidth);

      const pixelsA = contextA.getImageData(0, 0, columns, rows).data;
      const pixelsB = contextB.getImageData(0, 0, columns, rows).data;
      const leftMix = mixAt(time, 6.2, 14.6, 1.6);
      const rightMix = mixAt(time, 2.4, 10.4, 1.6);
      const tick = Math.floor(time * 7);

      visibleContext.clearRect(0, 0, width, height);
      visibleContext.fillStyle = "#0d0d0d";
      for (let j = 0; j < rows; j += 1) {
        const shift = hash(j, tick) > 0.965 ? Math.round((hash(tick, j) - 0.5) * 8) : 0;
        const y = (j + 0.5) * rowStep;
        for (let i = 0; i < columns; i += 1) {
          const sourceColumn = Math.max(0, Math.min(columns - 1, i - shift));
          const seed = seeds[j * columns + sourceColumn];
          const mix = i < columns / 2 ? leftMix : rightMix;
          const useOpenPose = seed < mix;
          const pixels = useOpenPose ? pixelsB : pixelsA;
          const pixelIndex = (j * columns + sourceColumn) * 4;
          let value = Math.max(0, Math.min(1, (1 - pixels[pixelIndex] / 255 - 0.16) / 0.42));
          value *= 0.86 + 0.14 * Math.sin(time * 3.2 + seed * 40);

          const centerX = Math.abs((i + 0.5) / columns - 0.5);
          value *= smooth(0.035, 0.11, centerX);
          const quietX = centerX / (height > width ? 0.44 : 0.2);
          const quietCenterY = height > width ? 0.33 : 0.385;
          const quietY = ((j + 0.5) * rowStep / height - quietCenterY) / 0.085;
          value *= smooth(0.85, 1.25, Math.hypot(quietX, quietY));

          if (mix > 0.001 && mix < 0.999 && Math.abs(seed - mix) < 0.12) {
            value *= Math.abs(seed - mix) / 0.12;
            if (hash(sourceColumn + tick, j) <= 0.4) value *= 0.3;
          }

          let level = 0;
          for (let k = 1; k < LEVELS.length; k += 1) {
            if (value >= LEVELS[k] - 0.13) level = LEVELS[k];
          }
          if (!level) continue;
          const dotRadius = radius * (level === 0.26 ? 0.38 : level);
          visibleContext.beginPath();
          visibleContext.arc((i + 0.5) * step, y, dotRadius, 0, Math.PI * 2);
          visibleContext.fill();
        }
      }
    };

    const start = () => {
      if (disposed || !image.complete || !image.naturalWidth) return;
      tiles = {
        LA: makeTile(image, SOURCE_RECTS.LA),
        RA: makeTile(image, SOURCE_RECTS.RA),
        LB: makeTile(image, SOURCE_RECTS.LB),
        RB: makeTile(image, SOURCE_RECTS.RB),
      };
      resize();
      startedAt = performance.now();
      window.__render = render;
      const animate = (now: number) => {
        if (disposed) return;
        render(reducedMotion ? 0 : (now - startedAt) / 1000);
        if (!reducedMotion) frame = window.requestAnimationFrame(animate);
      };
      animate(startedAt);
    };

    const observer = new ResizeObserver(resize);
    observer.observe(visibleCanvas);
    image.addEventListener("load", start, { once: true });
    if (image.complete && image.naturalWidth) start();
    image.addEventListener("error", () => {
      visibleCanvas.dataset.imageError = "true";
    }, { once: true });

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      image.removeEventListener("load", start);
      if (window.__render === render) delete window.__render;
    };
  }, []);

  return <canvas aria-hidden="true" className={styles.dotMatrixHands} id="dots" ref={canvasRef} />;
}
