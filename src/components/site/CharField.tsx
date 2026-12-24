import { useEffect, useRef } from "react";

const CELL = 15;
const REACH = 140;
const GLYPHS = "@%#*+=:-";

/** Raw characters that light up around the pointer. Draws only while something is lit. */
export function CharField() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const host = canvas?.parentElement;
    if (!canvas || !host || !window.matchMedia("(pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let cols = 0;
    let rows = 0;
    let lit = new Float32Array(0);
    let frame = 0;

    const size = () => {
      const { width, height } = host.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.font = '11px "Geist Mono", monospace';
      cols = Math.ceil(width / CELL);
      rows = Math.ceil(height / CELL);
      lit = new Float32Array(cols * rows);
    };

    const draw = () => {
      frame = 0;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let more = false;
      for (let n = 0; n < lit.length; n++) {
        const heat = lit[n];
        if (heat < 0.03) continue;
        const x = n % cols;
        const y = (n / cols) | 0;
        ctx.fillStyle = `rgba(255, 128, 108, ${heat * 0.75})`;
        ctx.fillText(GLYPHS[(x * 7 + y * 13) % GLYPHS.length], x * CELL, y * CELL + 11);
        lit[n] = heat * 0.93;
        more = true;
      }
      if (more) frame = requestAnimationFrame(draw);
    };

    const move = (e: PointerEvent) => {
      const box = host.getBoundingClientRect();
      const px = e.clientX - box.left;
      const py = e.clientY - box.top;
      const x1 = Math.min(cols - 1, ((px + REACH) / CELL) | 0);
      const y1 = Math.min(rows - 1, ((py + REACH) / CELL) | 0);
      for (let y = Math.max(0, ((py - REACH) / CELL) | 0); y <= y1; y++) {
        for (let x = Math.max(0, ((px - REACH) / CELL) | 0); x <= x1; x++) {
          const near = 1 - Math.hypot(x * CELL - px, y * CELL - py) / REACH;
          // only some cells answer, so it reads as scattered text rather than a spotlight
          if (near > 0 && (x * 31 + y * 17) % 3 !== 0) {
            const n = y * cols + x;
            lit[n] = Math.max(lit[n], near);
          }
        }
      }
      if (!frame) frame = requestAnimationFrame(draw);
    };

    size();
    const watch = new ResizeObserver(size);
    watch.observe(host);
    host.addEventListener("pointermove", move);
    return () => {
      watch.disconnect();
      host.removeEventListener("pointermove", move);
      cancelAnimationFrame(frame);
    };
  }, []);

  return <canvas ref={ref} className="charfield" aria-hidden="true" />;
}
