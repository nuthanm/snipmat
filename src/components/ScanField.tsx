"use client";

import { useEffect, useRef } from "react";

export function ScanField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, active: false };
    let cells = new Float32Array(0);
    let w = 0;
    let h = 0;
    let cols = 0;
    let rows = 0;
    let cell = 8;
    let gap = 2;
    let scanRow = 0;
    let scanDir = 1;
    let raf = 0;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas!.width = Math.floor(w * dpr);
      canvas!.height = Math.floor(h * dpr);
      canvas!.style.width = `${w}px`;
      canvas!.style.height = `${h}px`;
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx!.imageSmoothingEnabled = false;

      cell = w < 640 ? 10 : 8;
      gap = w < 640 ? 3 : 2;
      const step = cell + gap;
      cols = Math.ceil(w / step) + 1;
      rows = Math.ceil(h / step) + 1;
      cells = new Float32Array(cols * rows);
      scanRow = Math.floor(rows / 2);
    }

    function onPointer(e: PointerEvent | TouchEvent) {
      const t =
        "touches" in e && e.touches[0]
          ? e.touches[0]
          : (e as PointerEvent);
      mouse.tx = t.clientX / w;
      mouse.ty = t.clientY / h;
      mouse.active = true;
    }

    function onLeave() {
      mouse.active = false;
    }

    function frame(t: number) {
      raf = requestAnimationFrame(frame);
      const time = t * 0.001;
      const step = cell + gap;

      mouse.x += (mouse.tx - mouse.x) * 0.12;
      mouse.y += (mouse.ty - mouse.y) * 0.12;

      const speed = mouse.active ? 0.22 : 0.14;
      scanRow += scanDir * speed;
      if (scanRow >= rows + 2) {
        scanRow = rows + 2;
        scanDir = -1;
      }
      if (scanRow <= -2) {
        scanRow = -2;
        scanDir = 1;
      }

      if (mouse.active) {
        const targetRow = (mouse.y * h) / step;
        scanRow += (targetRow - scanRow) * 0.05;
      }

      const beamR = Math.round(scanRow);
      const mx = mouse.x * w;
      const my = mouse.y * h;
      const mouseCol = Math.floor(mx / step);
      const mouseRow = Math.floor(my / step);

      ctx!.clearRect(0, 0, w, h);

      for (let br = -3; br <= 3; br++) {
        const rr = beamR + br;
        if (rr < 0 || rr >= rows) continue;
        const fall = 1 - Math.abs(br) / 4;
        ctx!.fillStyle = `rgba(240, 210, 74,${0.045 * fall})`;
        ctx!.fillRect(0, rr * step, w, cell);
      }
      if (beamR >= 0 && beamR < rows) {
        ctx!.fillStyle = "rgba(243, 239, 228, 0.28)";
        ctx!.fillRect(
          0,
          beamR * step + Math.floor(cell * 0.35),
          w,
          Math.max(1, Math.floor(cell * 0.3)),
        );
      }

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c;
          const distRow = Math.abs(r - scanRow);
          const scanHit = distRow < 4.5 ? Math.max(0, 1 - distRow / 4.5) : 0;

          const dCol = c - mouseCol;
          const dRow = r - mouseRow;
          const mDist = Math.sqrt(dCol * dCol + dRow * dRow);
          const mouseHit =
            mouse.active && mDist < 7 ? Math.max(0, 1 - mDist / 7) : 0;

          const checker = (c + r) & 1 ? 0.05 : 0.1;
          const tick = 0.5 + 0.5 * Math.sin(time * 2.4 + c * 0.35 + r * 0.18);
          let a = checker + scanHit * 0.75 * tick + mouseHit * 0.55;

          cells[i] = Math.max(cells[i] * 0.88, scanHit * 0.55);
          a = Math.min(0.95, a + cells[i] * 0.4);
          if (a < 0.06) continue;

          let ox = 0;
          let oy = 0;
          if (mouseHit > 0.15) {
            const push = Math.round(mouseHit * 2);
            ox = dCol === 0 ? 0 : (dCol > 0 ? -push : push) * gap;
            oy = dRow === 0 ? 0 : (dRow > 0 ? -push : push) * gap;
          }
          if (scanHit > 0.4) {
            ox += ((c + Math.floor(time * 8)) % 3 - 1) * Math.round(scanHit);
          }

          const x = c * step + ox;
          const y = r * step + oy;
          const lit = scanHit > 0.45 || mouseHit > 0.5;
          const sz = lit ? cell : Math.max(2, cell - 2);

          ctx!.fillStyle = lit
            ? `rgba(240, 210, 74,${a})`
            : `rgba(243, 239, 228,${a})`;
          ctx!.fillRect(x, y, sz, sz);

          if (scanHit > 0.7 && cell >= 6) {
            ctx!.fillStyle = `rgba(255, 255, 255,${scanHit * 0.35})`;
            ctx!.fillRect(x + 1, y + 1, Math.max(1, sz - 4), Math.max(1, sz - 4));
          }
        }
      }
    }

    resize();
    raf = requestAnimationFrame(frame);

    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("pointerleave", onLeave);
    window.addEventListener("resize", resize);

    const onVis = () => {
      if (document.hidden) cancelAnimationFrame(raf);
      else raf = requestAnimationFrame(frame);
    };
    document.addEventListener("visibilitychange", onVis);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  return <canvas className="scan-field" ref={canvasRef} aria-hidden />;
}
