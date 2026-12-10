import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/* ── Project scroll section colors (soft low-strain cool tones) ── */
export const PROJECT_SECTION_COLORS_LIGHT = [
  {
    backgroundColor: "#EDF4FB",
    boxColor: "#D6E6F5",
    cursorColor: "#2576AD",
  },
  {
    backgroundColor: "#EFF2FA",
    boxColor: "#D9E1F5",
    cursorColor: "#4F62B0",
  },
  {
    backgroundColor: "#EDF6F7",
    boxColor: "#D3EAED",
    cursorColor: "#2B7A88",
  },
  {
    backgroundColor: "#F1F3F8",
    boxColor: "#DDE2EE",
    cursorColor: "#475569",
  },
  {
    backgroundColor: "#F4F2FA",
    boxColor: "#E0DAF2",
    cursorColor: "#6B5CA5",
  },
];

export const PROJECT_SECTION_COLORS_DARK = [
  {
    backgroundColor: "#141B26",
    boxColor: "#1E293B",
    cursorColor: "#5CB2DF",
  },
  {
    backgroundColor: "#161926",
    boxColor: "#21273D",
    cursorColor: "#7F9CF5",
  },
  {
    backgroundColor: "#131D22",
    boxColor: "#1C2D35",
    cursorColor: "#56B6C2",
  },
  {
    backgroundColor: "#171A21",
    boxColor: "#232834",
    cursorColor: "#94A3B8",
  },
  {
    backgroundColor: "#191826",
    boxColor: "#26243B",
    cursorColor: "#9F93E6",
  },
];

export const PROJECT_SECTION_COLORS = PROJECT_SECTION_COLORS_DARK;

/* ── Cursor helpers (theme-aware, calm steel-blue) ── */
export function getCursorColor(): string {
  if (typeof document !== "undefined" && !document.documentElement.classList.contains("dark")) {
    return "rgba(37, 118, 173, 0.58)";
  }
  return "rgba(92, 178, 223, 0.65)";
}

export function getCursorBackgroundColor(): string {
  if (typeof document !== "undefined" && !document.documentElement.classList.contains("dark")) {
    return "rgba(37, 118, 173, 0.1)";
  }
  return "rgba(92, 178, 223, 0.14)";
}

export const getProjectColor = (index: number, theme?: string) => {
  const isDark =
    theme !== undefined
      ? theme === "dark"
      : typeof document !== "undefined"
        ? document.documentElement.classList.contains("dark")
        : true;
  const palette = isDark ? PROJECT_SECTION_COLORS_DARK : PROJECT_SECTION_COLORS_LIGHT;
  return palette[index % palette.length];
};
