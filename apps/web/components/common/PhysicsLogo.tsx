"use client";

import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";

interface LetterPhysics {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
}

interface PhysicsLogoProps {
  compact?: boolean;
  className?: string;
}

const NAME_CHARS = "Manikanta".split("");
const ROLES = ["Developer", "Full Stack", "Sys Engineer"];

export default function PhysicsLogo({ compact = false, className }: PhysicsLogoProps) {
  const letterRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });

  const physicsRef = useRef<LetterPhysics[]>(
    NAME_CHARS.map(() => ({ x: 0, y: 0, vx: 0, vy: 0, rot: 0, vRot: 0 }))
  );

  const [roleIndex, setRoleIndex] = useState(0);
  const wakeLoopRef = useRef<() => void>(() => {});

  useEffect(() => {
    if (compact) return;
    const interval = setInterval(() => {
      setRoleIndex((prev) => (prev + 1) % ROLES.length);
    }, 2400);
    return () => clearInterval(interval);
  }, [compact]);

  const triggerWaveImpulse = useCallback(() => {
    physicsRef.current.forEach((p, idx) => {
      const phase = idx * 0.55;
      p.vy -= 5.0 + Math.sin(phase) * 2.0;
      p.vx += (idx - NAME_CHARS.length / 2) * 0.4;
      p.vRot += (idx % 2 === 0 ? 1 : -1) * 5.0;
    });
    wakeLoopRef.current();
  }, []);

  useEffect(() => {
    let rafId = 0;
    const stiffness = 0.14;
    const damping = 0.78;
    const rotStiffness = 0.12;
    const rotDamping = 0.76;
    const epsilon = 0.01;

    const tick = () => {
      rafId = 0;
      const pointer = pointerRef.current;
      let hasMotion = pointer.active;

      NAME_CHARS.forEach((_, idx) => {
        const el = letterRefs.current[idx];
        const state = physicsRef.current[idx];
        if (!el || !state) return;

        if (pointer.active) {
          const rect = el.getBoundingClientRect();
          const cx = rect.left + rect.width / 2;
          const cy = rect.top + rect.height / 2;
          const dx = cx - pointer.x;
          const dy = cy - pointer.y;
          const dist = Math.hypot(dx, dy);
          const radius = compact ? 55 : 85;

          if (dist > 1 && dist < radius) {
            const force = ((radius - dist) / radius) * 2.1;
            state.vx += (dx / dist) * force;
            state.vy += (dy / dist) * force - 0.35;
            state.vRot += (dx / dist) * 0.9;
          }
        }

        state.vx = (state.vx - state.x * stiffness) * damping;
        state.vy = (state.vy - state.y * stiffness) * damping;
        state.vRot = (state.vRot - state.rot * rotStiffness) * rotDamping;

        state.x += state.vx;
        state.y += state.vy;
        state.rot += state.vRot;

        const settled =
          Math.abs(state.x) < epsilon &&
          Math.abs(state.y) < epsilon &&
          Math.abs(state.vx) < epsilon &&
          Math.abs(state.vy) < epsilon &&
          Math.abs(state.rot) < epsilon &&
          Math.abs(state.vRot) < epsilon;

        if (settled) {
          state.x = 0;
          state.y = 0;
          state.vx = 0;
          state.vy = 0;
          state.rot = 0;
          state.vRot = 0;
          el.style.transform = '';
        } else {
          hasMotion = true;
          el.style.transform = `translate3d(${state.x.toFixed(2)}px, ${state.y.toFixed(2)}px, 0) rotate(${state.rot.toFixed(2)}deg)`;
        }
      });

      if (hasMotion) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const startLoop = () => {
      if (!rafId) {
        rafId = requestAnimationFrame(tick);
      }
    };
    wakeLoopRef.current = startLoop;

    return () => {
      wakeLoopRef.current = () => {};
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [compact]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    pointerRef.current = {
      x: e.clientX,
      y: e.clientY,
      active: true,
    };
    wakeLoopRef.current();
  };

  const handlePointerLeave = () => {
    pointerRef.current.active = false;
  };

  if (compact) {
    return (
      <div
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onClick={triggerWaveImpulse}
        className={cn("inline-flex items-center gap-2 select-none", className)}
      >
        {/* Simple clean geometric vector mark */}
        <svg
          width="22"
          height="22"
          viewBox="0 0 28 28"
          fill="none"
          aria-hidden="true"
          className="shrink-0"
        >
          <path
            d="M5 20V8L14 16L23 8V20"
            className="stroke-foreground"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="14" cy="22" r="2" className="fill-primary" />
        </svg>

        <span className="font-heading font-bold text-sm tracking-tight text-foreground inline-flex">
          {NAME_CHARS.map((char, i) => (
            <span
              key={i}
              ref={(el) => {
                letterRefs.current[i] = el;
              }}
              className="inline-block will-change-transform"
            >
              {char}
            </span>
          ))}
        </span>
      </div>
    );
  }

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onClick={triggerWaveImpulse}
      className={cn(
        "group relative flex flex-col items-center justify-center w-full py-2 select-none cursor-pointer",
        className
      )}
    >
      {/* Simple, clean static geometric monogram */}
      <svg
        width="36"
        height="36"
        viewBox="0 0 36 36"
        fill="none"
        aria-hidden="true"
        className="mb-2.5 transition-transform duration-300 group-hover:-translate-y-0.5"
      >
        <path
          d="M7 26V10L18 20L29 10V26"
          className="stroke-foreground"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="18" cy="29" r="2.2" className="fill-primary" />
      </svg>

      {/* Spring-Physics Interactive Name */}
      <div className="font-heading font-bold text-lg tracking-tight text-foreground inline-flex items-center">
        {NAME_CHARS.map((char, i) => (
          <span
            key={i}
            ref={(el) => {
              letterRefs.current[i] = el;
            }}
            className="inline-block will-change-transform transition-colors duration-200 group-hover:text-primary"
          >
            {char}
          </span>
        ))}
      </div>

      {/* Cycling Role Subtitle: Developer / Full Stack / Sys Engineer */}
      <div className="mt-1 h-4 flex items-center justify-center overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.span
            key={ROLES[roleIndex]}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.28, ease: "easeOut" }}
            className="font-mono text-[11px] tracking-wider text-muted-foreground"
          >
            {ROLES[roleIndex]}
          </motion.span>
        </AnimatePresence>
      </div>
    </div>
  );
}
