import { useEffect, useRef } from "react";
import { TOOLS, TOOL_IDS } from "./landingData.js";

/** Orbital approval machine — pointer-tilted canvas 3D projection */
export default function OrbitalCore({ approved }) {
  const canvasRef = useRef(null);
  const pointer = useRef({ x: 0, y: 0 });
  const approvedRef = useRef(approved);
  approvedRef.current = approved;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let w = 0;
    let h = 0;
    let active = true;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const nodes = TOOL_IDS.map((id, i) => ({
      id,
      color: TOOLS[id].color,
      phase: (i / TOOL_IDS.length) * Math.PI * 2,
      speed: 0.14 + i * 0.012,
      tilt: 0.42 + (i % 3) * 0.13,
    }));

    const dust = Array.from({ length: 70 }, () => ({
      a: Math.random() * Math.PI * 2,
      r: 0.55 + Math.random() * 0.75,
      s: 0.02 + Math.random() * 0.05,
      z: Math.random(),
    }));

    function resize() {
      const r = canvas.getBoundingClientRect();
      w = r.width;
      h = r.height;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    function draw(t) {
      if (!active) return;
      ctx.clearRect(0, 0, w, h);
      const cx = w / 2;
      const cy = h / 2;
      const R = Math.min(w, h) * 0.36;
      const px = pointer.current.x;
      const py = pointer.current.y;
      const time = reduced ? 1.2 : t / 1000;

      // Ambient dust
      for (const d of dust) {
        const a = d.a + time * d.s;
        const x = cx + Math.cos(a) * R * d.r + px * 14 * d.z;
        const y = cy + Math.sin(a) * R * d.r * 0.62 + py * 10 * d.z;
        ctx.fillStyle = `rgba(242,240,230,${0.08 + d.z * 0.22})`;
        ctx.beginPath();
        ctx.arc(x, y, 1.1, 0, Math.PI * 2);
        ctx.fill();
      }

      // Orbit rings
      for (let i = 0; i < 3; i++) {
        ctx.strokeStyle =
          i === 1 ? "rgba(198,242,78,0.28)" : "rgba(242,240,230,0.13)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(
          cx + px * 6,
          cy + py * 5,
          R * (0.72 + i * 0.2),
          R * (0.72 + i * 0.2) * (0.4 + i * 0.1),
          -0.18 + px * 0.05,
          0,
          Math.PI * 2,
        );
        ctx.stroke();
      }

      // Command path dashed arc into core
      ctx.strokeStyle = approvedRef.current
        ? "rgba(198,242,78,0.9)"
        : "rgba(242,240,230,0.35)";
      ctx.setLineDash([3, 7]);
      ctx.lineDashOffset = reduced ? 0 : -time * 26;
      ctx.beginPath();
      ctx.moveTo(cx - R * 1.35, cy + R * 0.95);
      ctx.quadraticCurveTo(cx - R * 0.4, cy + R * 0.25, cx, cy);
      ctx.stroke();
      ctx.setLineDash([]);

      // Core approval ring
      const pulse = reduced ? 0 : Math.sin(time * 2) * 3;
      ctx.strokeStyle = approvedRef.current
        ? "#c6f24e"
        : "rgba(242,240,230,0.85)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 0.3 + pulse, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = "rgba(198,242,78,0.35)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(
        cx,
        cy,
        R * 0.38 - pulse,
        time * 0.4,
        time * 0.4 + Math.PI * 1.3,
      );
      ctx.stroke();

      ctx.fillStyle = approvedRef.current ? "#c6f24e" : "#f2f0e6";
      ctx.beginPath();
      ctx.arc(cx, cy, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "rgba(242,240,230,0.75)";
      ctx.font = '500 10px "JetBrains Mono", monospace';
      ctx.textAlign = "center";
      ctx.fillText(
        approvedRef.current ? "APPROVED" : "APPROVAL GATE",
        cx,
        cy + R * 0.3 + 24,
      );

      // Tool nodes in pseudo-3D orbit
      const sorted = nodes
        .map((n) => {
          const a = n.phase + time * n.speed;
          const x3 = Math.cos(a);
          const z3 = Math.sin(a);
          return {
            ...n,
            x: cx + x3 * R * 1.05 + px * (10 + z3 * 8),
            y: cy + z3 * R * n.tilt + py * 8,
            z: z3,
            scale: 0.75 + (z3 + 1) * 0.22,
          };
        })
        .sort((a, b) => a.z - b.z);

      for (const n of sorted) {
        ctx.strokeStyle = "rgba(242,240,230,0.14)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(n.x, n.y);
        ctx.stroke();

        const r = 15 * n.scale;
        ctx.fillStyle = "#161613";
        ctx.strokeStyle = n.color;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = n.color;
        ctx.beginPath();
        ctx.arc(n.x, n.y, 3.2 * n.scale, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(242,240,230,${0.45 + (n.z + 1) * 0.27})`;
        ctx.font = `500 ${Math.round(10 * n.scale)}px "JetBrains Mono", monospace`;
        ctx.fillText(TOOLS[n.id].name.toUpperCase(), n.x, n.y + r + 15);
      }

      if (!reduced && active) {
        raf = requestAnimationFrame(draw);
      }
    }

    raf = requestAnimationFrame(draw);
    return () => {
      active = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-label="Orbital diagram: Gmail, Calendar, Instagram, Search and Calculator orbiting an approval gate"
      role="img"
      className="h-full w-full touch-none"
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        pointer.current = {
          x: ((e.clientX - r.left) / r.width - 0.5) * 2,
          y: ((e.clientY - r.top) / r.height - 0.5) * 2,
        };
      }}
      onPointerLeave={() => {
        pointer.current = { x: 0, y: 0 };
      }}
    />
  );
}
