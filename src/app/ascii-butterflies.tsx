"use client";

import { useEffect, useRef } from "react";
import { AnimalEngine } from "@/lib/ascii-animals/engine";
import { butterflies } from "@/lib/ascii-animals/animals/butterflies";

export default function AsciiButterflies() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new AnimalEngine(canvas, {
      animal: butterflies,
      theme: "dark",
      tuning: {
        density: 1.05,
        direction: 49,
        speed: 1.05,
        sway: 0,
        spread: 0,
        size: 1.6,
        farthest: 0.18,
        farBias: 1.7,
        grip: 5,
        separation: 700,
        flutter: 0,
        glide: 2.75,
        flapRate: 1,
      },
    });

    return () => engine.destroy();
  }, []);

  return <canvas ref={canvasRef} className="ascii-butterflies" aria-hidden="true" />;
}
