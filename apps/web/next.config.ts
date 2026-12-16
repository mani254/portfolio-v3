import type { NextConfig } from "next";
import {
  PHASE_DEVELOPMENT_SERVER,
  PHASE_PRODUCTION_SERVER,
} from "next/constants";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

function loadRootEnvWithoutNodeEnv(envPath: string) {
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    if (!key || key === "NODE_ENV" || key in process.env) continue;
    let value = line.slice(eqIdx + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    process.env[key] = value;
  }
}

loadRootEnvWithoutNodeEnv(path.resolve(__dirname, "../../.env"));

const remotePatterns: NonNullable<NextConfig["images"]>["remotePatterns"] = [
  {
    protocol: "https",
    hostname: "**.r2.dev",
  },
  {
    protocol: "http",
    hostname: "localhost",
  },
  {
    protocol: "http",
    hostname: "127.0.0.1",
  },
];

for (const optionalUrl of [
  process.env.CLOUDFLARE_R2_PUBLIC_URL,
  process.env.NEXT_PUBLIC_CMS_URL,
  process.env.CMS_URL,
]) {
  if (!optionalUrl) continue;
  try {
    const parsed = new URL(optionalUrl);
    const protocol = parsed.protocol.replace(":", "") as "http" | "https";
    if (
      !remotePatterns.some(
        (p) => p.hostname === parsed.hostname && p.protocol === protocol
      )
    ) {
      remotePatterns.push({
        protocol,
        hostname: parsed.hostname,
      });
    }
  } catch {
    // Ignore invalid optional URL
  }
}

const nextConfig: NextConfig = {
  transpilePackages: [
    "@org/ui",
    "@org/shared",
    "@org/internal-sdk",
    "@org/content-renderer",
  ],
  images: {
    remotePatterns,
  },
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      ".cjs": [".cts", ".cjs"],
      ".js": [".ts", ".tsx", ".js", ".jsx"],
      ".mjs": [".mts", ".mjs"],
    };
    return webpackConfig;
  },
};

export default function nextConfigWrapper(phase: string): NextConfig {
  if (phase === PHASE_DEVELOPMENT_SERVER || phase === PHASE_PRODUCTION_SERVER) {
    execFileSync(
      "node",
      [
        path.resolve(__dirname, "../../tools/scripts/validate-env.mjs"),
        "--app",
        "web",
      ],
      { stdio: "inherit" }
    );
  }
  return nextConfig;
}
