import React from "react";
import { SkinConfig } from "@/lib/skins";

export default function ShipPreview({ skin, className = "w-16 h-16" }: { skin: SkinConfig; className?: string }) {
  const hasGlow = skin.effects.includes("glow");
  const hasNeon = skin.effects.includes("neonPulse");
  const hasCore = skin.effects.includes("energyCore");

  return (
    <svg 
      viewBox="0 0 100 100" 
      className={`${className} ${hasGlow ? 'drop-shadow-[0_0_10px_currentColor]' : 'drop-shadow-md'}`}
      style={{ color: skin.colors.main }}
    >
      <defs>
        <linearGradient id={`hull-${skin.id}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={skin.colors.main} />
          <stop offset="100%" stopColor={skin.colors.sub} />
        </linearGradient>

        {hasCore && (
          <radialGradient id={`core-${skin.id}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={skin.colors.neon || "#fff"} stopOpacity="1" />
            <stop offset="100%" stopColor={skin.colors.sub} stopOpacity="0" />
          </radialGradient>
        )}
      </defs>

      {/* Main Body / Hull */}
      <polygon 
        points="50,10 80,70 50,60 20,70" 
        fill={`url(#hull-${skin.id})`}
        stroke={hasNeon ? (skin.colors.neon || skin.colors.main) : "rgba(255,255,255,0.2)"}
        strokeWidth="2"
      />

      {/* Cockpit */}
      <polygon 
        points="50,25 60,50 50,55 40,50" 
        fill="rgba(255,255,255,0.8)" 
      />

      {/* Left Wing */}
      <polygon 
        points="20,50 5,80 20,70" 
        fill={skin.colors.sub}
        stroke={hasNeon ? skin.colors.neon : "transparent"}
        strokeWidth="1"
      />

      {/* Right Wing */}
      <polygon 
        points="80,50 95,80 80,70" 
        fill={skin.colors.sub}
        stroke={hasNeon ? skin.colors.neon : "transparent"}
        strokeWidth="1"
      />

      {/* Energy Core */}
      {hasCore && (
        <circle 
          cx="50" 
          cy="45" 
          r="8" 
          fill={`url(#core-${skin.id})`} 
        />
      )}

      {/* Engine Exhausts */}
      <rect x="35" y="65" width="10" height="15" fill={skin.colors.engine || "#ff6600"} className="animate-pulse" />
      <rect x="55" y="65" width="10" height="15" fill={skin.colors.engine || "#ff6600"} className="animate-pulse" />
    </svg>
  );
}
