"use client";

import { cn } from "@/lib/utils";
import { useCallback, useEffect, useRef } from "react";

interface SimNode {
  id: string;
  label: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  mass: number;
  colorDark: string;
  colorLight: string;
  isCore?: boolean;
}

interface SpringEdge {
  a: number;
  b: number;
  restLength: number;
  stiffness: number;
  packetT: number;
  packetSpeed: number;
}

interface Ripple {
  x: number;
  y: number;
  r: number;
  maxR: number;
  alpha: number;
}

const NODE_SPECS = [
  { id: "core", label: "Core", radius: 34, colorDark: "#5cb2df", colorLight: "#2576ad", isCore: true },
  { id: "fe", label: "Frontend", radius: 30, colorDark: "#7ea6e0", colorLight: "#3b6db3" },
  { id: "be", label: "Backend", radius: 30, colorDark: "#8c9be6", colorLight: "#4d5eb8" },
  { id: "db", label: "Databases", radius: 31, colorDark: "#63b7c4", colorLight: "#267d8c" },
  { id: "sys", label: "Systems", radius: 29, colorDark: "#91a3b8", colorLight: "#4b5d73" },
  { id: "rt", label: "Real-Time", radius: 30, colorDark: "#59c3d1", colorLight: "#228594" },
  { id: "ai", label: "AI / LLMs", radius: 29, colorDark: "#9c94e0", colorLight: "#5d55a6" },
];

const EDGE_PAIRS: [number, number][] = [
  [0, 1],
  [0, 2],
  [0, 3],
  [0, 4],
  [0, 5],
  [0, 6],
  [1, 5],
  [2, 3],
  [2, 4],
  [3, 4],
  [5, 6],
];

export default function HeroPhysicsPlayground({ className }: { className?: string }) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const simRef = useRef<{
    nodes: SimNode[];
    edges: SpringEdge[];
    ripples: Ripple[];
    pendingBursts: Array<{ x: number; y: number }>;
    width: number;
    height: number;
    dragIndex: number | null;
    pointer: { x: number; y: number; vx: number; vy: number; inside: boolean; down: boolean };
    isDark: boolean;
  }>({
    nodes: [],
    edges: [],
    ripples: [],
    pendingBursts: [],
    width: 420,
    height: 360,
    dragIndex: null,
    pointer: { x: 0, y: 0, vx: 0, vy: 0, inside: false, down: false },
    isDark: true,
  });

  const initSimulation = useCallback((width: number, height: number) => {
    const cx = width / 2;
    const cy = height / 2;
    const ringR = Math.min(width, height) * 0.32;

    const nodes: SimNode[] = NODE_SPECS.map((spec, idx) => {
      if (idx === 0) {
        return {
          ...spec,
          x: cx,
          y: cy,
          vx: 0,
          vy: 0,
          mass: spec.radius * spec.radius * 0.025,
        };
      }
      const angle = ((idx - 1) / (NODE_SPECS.length - 1)) * Math.PI * 2 - Math.PI / 2;
      return {
        ...spec,
        x: cx + Math.cos(angle) * ringR,
        y: cy + Math.sin(angle) * ringR,
        vx: -Math.sin(angle) * 0.6,
        vy: Math.cos(angle) * 0.6,
        mass: spec.radius * spec.radius * 0.02,
      };
    });

    const edges: SpringEdge[] = EDGE_PAIRS.map(([a, b], idx) => {
      const dx = nodes[b].x - nodes[a].x;
      const dy = nodes[b].y - nodes[a].y;
      const d = Math.hypot(dx, dy);
      return {
        a,
        b,
        restLength: Math.max(96, Math.min(145, d)),
        stiffness: a === 0 ? 0.013 : 0.006,
        packetT: (idx * 0.17) % 1,
        packetSpeed: 0.0042 + (idx % 3) * 0.0016,
      };
    });

    simRef.current.nodes = nodes;
    simRef.current.edges = edges;
    simRef.current.ripples = [];
    simRef.current.width = width;
    simRef.current.height = height;
  }, []);

  useEffect(() => {
    const updateThemeFlag = () => {
      simRef.current.isDark = document.documentElement.classList.contains("dark");
    };
    updateThemeFlag();
    window.addEventListener("portfolio-theme-change", updateThemeFlag);

    const canvas = canvasRef.current;
    const wrapper = wrapperRef.current;
    if (!canvas || !wrapper) {
      return () => window.removeEventListener("portfolio-theme-change", updateThemeFlag);
    }

    let resolvedFontFamily = "'Inter', system-ui, sans-serif";
    const refreshFontFamily = () => {
      const computed = window.getComputedStyle(wrapper).fontFamily;
      if (computed) resolvedFontFamily = computed;
    };
    refreshFontFamily();

    const resize = () => {
      const rect = wrapper.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(280, Math.floor(rect.width));
      const h = Math.max(320, Math.floor(rect.height));
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      const ctx = canvas.getContext("2d");
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (simRef.current.nodes.length === 0) {
        initSimulation(w, h);
      } else {
        simRef.current.width = w;
        simRef.current.height = h;
      }
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrapper);

    let rafId = 0;

    const stepPhysics = () => {
      const sim = simRef.current;
      const { nodes, edges, width, height, dragIndex, pointer } = sim;
      const cx = width / 2;
      const cy = height / 2;

      while (sim.pendingBursts.length > 0) {
        const burst = sim.pendingBursts.shift();
        if (!burst) continue;
        sim.ripples.push({ x: burst.x, y: burst.y, r: 6, maxR: 165, alpha: 0.65 });
        for (const n of nodes) {
          const dx = n.x - burst.x;
          const dy = n.y - burst.y;
          const dist = Math.hypot(dx, dy) || 1;
          if (dist < 195) {
            const push = ((195 - dist) / 195) * (n.isCore ? 2.5 : 7.5);
            n.vx += (dx / dist) * push;
            n.vy += (dy / dist) * push;
          }
        }
      }

      const now = performance.now();

      // 1. Zero-Gravity drift + Core center anchor + Pointer repulsion
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        if (dragIndex === i) {
          n.x += (pointer.x - n.x) * 0.35;
          n.y += (pointer.y - n.y) * 0.35;
          n.vx = pointer.vx * 0.52;
          n.vy = pointer.vy * 0.52;
          continue;
        }

        if (n.isCore) {
          n.vx += (cx - n.x) * 0.032;
          n.vy += (cy - n.y) * 0.032;
        } else {
          const dx = cx - n.x;
          const dy = cy - n.y;
          n.vx += Math.sin(now * 0.0008 + i * 1.4) * 0.006 - dy * 0.00028;
          n.vy += Math.cos(now * 0.0009 + i * 1.1) * 0.006 + dx * 0.00028;
        }

        if (pointer.inside && dragIndex === null) {
          const dx = n.x - pointer.x;
          const dy = n.y - pointer.y;
          const dist = Math.hypot(dx, dy);
          const fieldR = 110;
          if (dist > 1 && dist < fieldR) {
            const strength = ((fieldR - dist) / fieldR) * (n.isCore ? 0.25 : 0.65);
            n.vx += (dx / dist) * strength;
            n.vy += (dy / dist) * strength;
          }
        }
      }

      // 2. Spring Constraints
      for (let i = 0; i < edges.length; i++) {
        const edge = edges[i];
        const a = nodes[edge.a];
        const b = nodes[edge.b];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy) || 0.001;
        const displacement = dist - edge.restLength;
        const force = displacement * edge.stiffness;
        const fx = (dx / dist) * force;
        const fy = (dy / dist) * force;

        if (dragIndex !== edge.a) {
          a.vx += fx / a.mass;
          a.vy += fy / a.mass;
        }
        if (dragIndex !== edge.b) {
          b.vx -= fx / b.mass;
          b.vy -= fy / b.mass;
        }

        edge.packetT = (edge.packetT + edge.packetSpeed) % 1;
      }

      // 3. Integrate & Boundary Collisions
      const damping = 0.99;
      const restitution = 0.84;
      const pad = 14;

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        if (dragIndex === i) continue;

        n.vx *= n.isCore ? 0.88 : damping;
        n.vy *= n.isCore ? 0.88 : damping;

        const speed = Math.hypot(n.vx, n.vy);
        if (speed > 14) {
          n.vx = (n.vx / speed) * 14;
          n.vy = (n.vy / speed) * 14;
        }

        n.x += n.vx;
        n.y += n.vy;

        if (n.x - n.radius < pad) {
          n.x = pad + n.radius;
          n.vx = Math.abs(n.vx) * restitution;
        } else if (n.x + n.radius > width - pad) {
          n.x = width - pad - n.radius;
          n.vx = -Math.abs(n.vx) * restitution;
        }

        if (n.y - n.radius < pad) {
          n.y = pad + n.radius;
          n.vy = Math.abs(n.vy) * restitution;
        } else if (n.y + n.radius > height - pad) {
          n.y = height - pad - n.radius;
          n.vy = -Math.abs(n.vy) * restitution;
        }
      }

      // 4. Pairwise Elastic Collisions
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i];
          const b = nodes[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy) || 0.001;
          const minDist = a.radius + b.radius + 6;

          if (dist < minDist) {
            const nx = dx / dist;
            const ny = dy / dist;
            const overlap = minDist - dist;
            const totalMass = a.mass + b.mass;

            if (dragIndex !== i) {
              a.x -= nx * overlap * (b.mass / totalMass);
              a.y -= ny * overlap * (b.mass / totalMass);
            }
            if (dragIndex !== j) {
              b.x += nx * overlap * (a.mass / totalMass);
              b.y += ny * overlap * (a.mass / totalMass);
            }

            const rvx = b.vx - a.vx;
            const rvy = b.vy - a.vy;
            const velAlongNormal = rvx * nx + rvy * ny;

            if (velAlongNormal < 0) {
              const e = 0.85;
              const jImpulse = (-(1 + e) * velAlongNormal) / (1 / a.mass + 1 / b.mass);
              const ix = jImpulse * nx;
              const iy = jImpulse * ny;

              if (dragIndex !== i) {
                a.vx -= ix / a.mass;
                a.vy -= iy / a.mass;
              }
              if (dragIndex !== j) {
                b.vx += ix / b.mass;
                b.vy += iy / b.mass;
              }
            }
          }
        }
      }

      // 5. Shockwave ripples
      sim.ripples = sim.ripples.filter((rip) => {
        rip.r += 6;
        rip.alpha *= 0.92;
        return rip.r < rip.maxR && rip.alpha > 0.02;
      });
    };

    const draw = () => {
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const sim = simRef.current;
      const { nodes, edges, ripples, width, height, pointer, dragIndex, isDark } = sim;

      ctx.clearRect(0, 0, width, height);

      // Subtle pointer field
      if (pointer.inside && dragIndex === null) {
        const grad = ctx.createRadialGradient(pointer.x, pointer.y, 4, pointer.x, pointer.y, 85);
        grad.addColorStop(0, isDark ? "rgba(92, 178, 223, 0.1)" : "rgba(37, 118, 173, 0.08)");
        grad.addColorStop(1, "rgba(92, 178, 223, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 85, 0, Math.PI * 2);
        ctx.fill();
      }

      // Shockwave ripples
      for (const rip of ripples) {
        ctx.strokeStyle = isDark
          ? `rgba(92, 178, 223, ${rip.alpha.toFixed(2)})`
          : `rgba(37, 118, 173, ${rip.alpha.toFixed(2)})`;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(rip.x, rip.y, rip.r, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Spring edges + smooth traveling pulses
      for (const edge of edges) {
        const a = nodes[edge.a];
        const b = nodes[edge.b];
        const dist = Math.hypot(b.x - a.x, b.y - a.y);
        const tension = Math.min(1, Math.abs(dist - edge.restLength) / 95);

        ctx.strokeStyle = isDark
          ? `rgba(150, 161, 178, ${(0.18 + tension * 0.35).toFixed(2)})`
          : `rgba(71, 85, 105, ${(0.14 + tension * 0.3).toFixed(2)})`;
        ctx.lineWidth = 1.1 + tension * 1.1;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();

        const px = a.x + (b.x - a.x) * edge.packetT;
        const py = a.y + (b.y - a.y) * edge.packetT;
        ctx.fillStyle = isDark ? b.colorDark : b.colorLight;
        ctx.beginPath();
        ctx.arc(px, py, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Crisp shadow-free Skill Nodes
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const isGrabbed = dragIndex === i;
        const accent = isDark ? n.colorDark : n.colorLight;

        ctx.fillStyle = isDark ? "#1b202b" : "#f8fafc";
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = accent;
        ctx.lineWidth = isGrabbed ? 2.2 : n.isCore ? 1.8 : 1.35;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = isDark ? "#dde3ec" : "#1f2633";
        ctx.font = n.isCore
          ? `700 12.5px ${resolvedFontFamily}`
          : `600 11px ${resolvedFontFamily}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(n.label, n.x, n.y);
      }
    };

    let isIntersecting = true;
    const isActive = () => isIntersecting && !document.hidden;

    const loop = () => {
      rafId = 0;
      if (!isActive()) return;
      stepPhysics();
      draw();
      rafId = requestAnimationFrame(loop);
    };

    const startLoop = () => {
      if (!rafId && isActive()) {
        rafId = requestAnimationFrame(loop);
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        isIntersecting = entries.some((entry) => entry.isIntersecting);
        if (isActive()) {
          startLoop();
        } else if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      },
      { threshold: 0.05 },
    );
    io.observe(wrapper);

    const handleVisibilityChange = () => {
      if (isActive()) {
        startLoop();
      } else if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    startLoop();

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      io.disconnect();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      ro.disconnect();
      window.removeEventListener("portfolio-theme-change", updateThemeFlag);
    };
  }, [initSimulation]);

  const getLocalCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const handlePointerDown = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    const { x, y } = getLocalCoords(e);
    const sim = simRef.current;
    sim.pointer.x = x;
    sim.pointer.y = y;
    sim.pointer.down = true;
    sim.pointer.inside = true;

    for (let i = sim.nodes.length - 1; i >= 0; i--) {
      const n = sim.nodes[i];
      if (Math.hypot(n.x - x, n.y - y) <= n.radius + 6) {
        sim.dragIndex = i;
        e.currentTarget.setPointerCapture(e.pointerId);
        return;
      }
    }

    sim.pendingBursts.push({ x, y });
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { x, y } = getLocalCoords(e);
    const sim = simRef.current;
    sim.pointer.vx = x - sim.pointer.x;
    sim.pointer.vy = y - sim.pointer.y;
    sim.pointer.x = x;
    sim.pointer.y = y;
    sim.pointer.inside = true;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const sim = simRef.current;
    sim.dragIndex = null;
    sim.pointer.down = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handlePointerLeave = () => {
    const sim = simRef.current;
    if (sim.dragIndex === null) {
      sim.pointer.inside = false;
    }
  };

  return (
    <div
      ref={wrapperRef}
      className={cn("relative w-full h-[350px] sm:h-[390px] touch-none select-none", className)}
    >
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="Interactive architecture diagram connecting Core, Frontend, Backend, Databases, Systems, Real-Time, and AI/LLMs nodes"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerLeave}
        className="block w-full h-full cursor-grab active:cursor-grabbing"
      />
    </div>
  );
}
