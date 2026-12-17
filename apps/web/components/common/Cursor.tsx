"use client";

import { useIsMobile } from "@/hooks/use-mobile";
import { getCursorBackgroundColor, getCursorColor } from "@/lib/utils";
import gsap from "gsap";
import { useCallback, useEffect, useRef } from "react";

function Cursor() {
  const cursorRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const xToRef = useRef<gsap.QuickToFunc | null>(null);
  const yToRef = useRef<gsap.QuickToFunc | null>(null);

  const isMobile = useIsMobile();

  const updateCursorStyles = useCallback(
    ({
      width,
      height,
      mixBlendMode,
      backgroundColor = getCursorColor(),
      duration = 0.25,
    }: {
      width: string;
      height: string;
      mixBlendMode: string;
      backgroundColor?: string;
      duration?: number;
    }) => {
      if (cursorRef.current) {
        gsap.to(cursorRef.current, {
          width,
          height,
          duration,
          ease: "power2.out",
        });
        cursorRef.current.style.mixBlendMode = mixBlendMode;
        cursorRef.current.style.backgroundColor = backgroundColor;
      }
    },
    []
  );

  const handleMouseMove = useCallback((event: MouseEvent) => {
    xToRef.current?.(event.clientX);
    yToRef.current?.(event.clientY);
  }, []);

  const handleLinkCursorEnter = useCallback(() => {
    const cursorColor = getCursorBackgroundColor();
    updateCursorStyles({
      width: "60px",
      height: "60px",
      mixBlendMode: "normal",
      backgroundColor: cursorColor,
    });
  }, [updateCursorStyles]);

  const handleLinkCursorLeave = useCallback(() => {
    updateCursorStyles({
      width: "12px",
      height: "12px",
      mixBlendMode: "normal",
    });
  }, [updateCursorStyles]);

  useEffect(() => {
    if (isMobile) return;
    if (typeof window !== "undefined" && !window.matchMedia("(pointer: fine)").matches) {
      return;
    }

    const cursorEl = cursorRef.current;
    if (!cursorEl) return;

    xToRef.current = gsap.quickTo(cursorEl, "x", {
      duration: 0.25,
      ease: "power2.out",
    });
    yToRef.current = gsap.quickTo(cursorEl, "y", {
      duration: 0.25,
      ease: "power2.out",
    });

    document.addEventListener("mousemove", handleMouseMove);

    const handleMouseOver = (event: MouseEvent) => {
      const target = (event.target as HTMLElement)?.closest(".hover-link");
      if (target) {
        handleLinkCursorEnter();
      }
    };

    const handleMouseOut = (event: MouseEvent) => {
      const target = (event.target as HTMLElement)?.closest(".hover-link");
      if (target) {
        const related = event.relatedTarget as HTMLElement | null;
        if (!related || !target.contains(related)) {
          handleLinkCursorLeave();
        }
      }
    };

    const handleThemeChange = () => {
      if (cursorRef.current) {
        cursorRef.current.style.backgroundColor = getCursorColor();
      }
    };

    document.addEventListener("mouseover", handleMouseOver);
    document.addEventListener("mouseout", handleMouseOut);
    window.addEventListener("portfolio-theme-change", handleThemeChange);

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseover", handleMouseOver);
      document.removeEventListener("mouseout", handleMouseOut);
      window.removeEventListener("portfolio-theme-change", handleThemeChange);
      xToRef.current = null;
      yToRef.current = null;
      if (cursorEl) {
        gsap.killTweensOf(cursorEl);
      }
    };
  }, [isMobile, handleMouseMove, handleLinkCursorEnter, handleLinkCursorLeave]);

  return (
    <div
      className="hidden md:flex rounded-full fixed top-0 left-0 z-50 items-center justify-center w-3 h-3 pointer-events-none"
      style={{
        background: "rgba(92, 178, 223, 0.65)",
        transform: "translate(-50%, -50%)",
      }}
      ref={cursorRef}
    >
      <span className="text-xxs text-center" ref={textRef}></span>
    </div>
  );
}

export default Cursor;
