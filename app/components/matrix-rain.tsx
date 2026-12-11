"use client";

import { useEffect, useRef } from "react";

export default function MatrixRain() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const chars =
      "アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン0123456789ABCDEF<>{}[]|/\\";
    const fontSize = 14;
    const columns = Math.floor(canvas.width / fontSize);

    // Drops mulai dari posisi acak agar langsung penuh dari awal
    const drops: number[] = Array.from(
      { length: columns },
      () => Math.floor(Math.random() * (canvas.height / fontSize))
    );

    // Isi canvas hitam penuh sebelum animasi mulai
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const draw = () => {
      // Trail lebih pendek agar karakter langsung terlihat jelas
      ctx.fillStyle = "rgba(0, 0, 0, 0.15)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.font = `${fontSize}px monospace`;

      for (let i = 0; i < drops.length; i++) {
        const char = chars[Math.floor(Math.random() * chars.length)];
        const x = i * fontSize;
        const y = drops[i] * fontSize;

        // Head karakter paling terang
        ctx.fillStyle = "#00ff41";
        ctx.fillText(char, x, y);

        // Karakter di belakangnya lebih redup
        if (drops[i] > 1) {
          ctx.fillStyle = "rgba(0, 200, 50, 0.6)";
          ctx.fillText(
            chars[Math.floor(Math.random() * chars.length)],
            x,
            (drops[i] - 1) * fontSize
          );
        }

        // Reset drop ke atas secara acak
        if (y > canvas.height && Math.random() > 0.975) {
          drops[i] = 0;
        }
        drops[i]++;
      }
    };

    const interval = setInterval(draw, 45);

    return () => {
      clearInterval(interval);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 z-0 opacity-20 pointer-events-none"
      aria-hidden="true"
    />
  );
}
