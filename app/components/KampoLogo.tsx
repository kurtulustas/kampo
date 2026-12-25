"use client";

import React from "react";

export function KampoLogo({ size = 36 }: { size?: number }) {
  return (
    <div
      style={{ width: size, height: size }}
      className="relative shrink-0 rounded-[26%] bg-[#111114] border border-white/15 shadow-[0_6px_22px_rgba(204,255,0,0.16)] flex items-center justify-center overflow-hidden"
    >
      <div className="pointer-events-none absolute -top-1/2 -right-1/4 w-full h-full rounded-full bg-[#CCFF00]/18 blur-md" />
      <svg
        viewBox="0 0 42 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="relative z-10 w-[78%] h-auto"
      >
        <rect
          x="3"
          y="4.5"
          width="14.5"
          height="13.5"
          rx="4"
          fill="#09090B"
          stroke="#CCFF00"
          strokeWidth="2.5"
        />
        <rect
          x="24.5"
          y="4.5"
          width="14.5"
          height="13.5"
          rx="4"
          fill="#09090B"
          stroke="#FAFAFA"
          strokeWidth="2.5"
        />
        <path
          d="M17.5 10.2C18.9 8.4 23.1 8.4 24.5 10.2"
          stroke="#CCFF00"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path d="M1.2 8.5H3" stroke="#CCFF00" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M39 8.5H40.8" stroke="#FAFAFA" strokeWidth="2.4" strokeLinecap="round" />
        <path
          d="M6.8 9L9.4 7.4"
          stroke="#CCFF00"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
        <path
          d="M28.3 9L30.9 7.4"
          stroke="rgba(250,250,250,0.8)"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

export function GlassesIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className={className}
    >
      <rect x="2" y="8" width="8" height="7" rx="2.2" />
      <rect x="14" y="8" width="8" height="7" rx="2.2" />
      <path d="M10 11c.8-.9 3.2-.9 4 0" strokeLinecap="round" />
      <path d="M2 10.5H1M23 10.5h-1" strokeLinecap="round" />
    </svg>
  );
}
