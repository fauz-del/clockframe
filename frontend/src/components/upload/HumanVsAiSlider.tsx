"use client";

import { useState, useRef } from "react";
import { MoveHorizontal, Eye, Cpu } from "lucide-react";

interface HumanVsAiSliderProps {
  videoUrl: string;
  diagnosticUrl?: string;
  strength: string;
}

export default function HumanVsAiSlider({
  videoUrl,
  diagnosticUrl,
  strength,
}: HumanVsAiSliderProps) {
  const [sliderPos, setSliderPos] = useState(50);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleMove = (clientX: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(clientX - rect.left, rect.width));
    setSliderPos(Math.round((x / rect.width) * 100));
  };

  return (
    <div className="mt-6 rounded-2xl border border-ink bg-bone p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] font-bold">
        <span className="flex items-center gap-1.5 text-ink">
          <Eye className="h-3.5 w-3.5 text-signal" />
          LEFT: HUMAN EYE VIEW (SHIELDED)
        </span>
        <span className="flex items-center gap-1.5 text-signal">
          <Cpu className="h-3.5 w-3.5" />
          RIGHT: EDGE PERTURBATION MAP ({strength.toUpperCase()})
        </span>
      </div>

      <div
        ref={containerRef}
        onMouseMove={(e) => {
          if (e.buttons === 1) handleMove(e.clientX);
        }}
        onTouchMove={(e) => handleMove(e.touches[0].clientX)}
        onClick={(e) => handleMove(e.clientX)}
        className="relative h-[260px] w-full cursor-ew-resize select-none overflow-hidden rounded-xl border border-ink bg-ink sm:h-[320px]"
      >
        {/* Base Layer: OpenCV Edge Perturbation Map (Right Side) */}
        <div className="absolute inset-0">
          {diagnosticUrl ? (
            <img
              src={diagnosticUrl}
              alt="OpenCV Canny Edge Perturbation Map"
              className="h-full w-full object-cover"
            />
          ) : (
            <video
              src={videoUrl}
              autoPlay
              loop
              muted
              playsInline
              className="h-full w-full object-cover contrast-200 saturate-200 hue-rotate-180 invert"
            />
          )}
          <span className="pointer-events-none absolute bottom-3 right-3 rounded-md border border-ink bg-signal px-2 py-0.5 font-mono text-[10px] font-bold text-white">
            TEMPORAL EDGE JITTER ZONE
          </span>
        </div>

        {/* Clipped Layer: Clean Shielded Video (Left Side) */}
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
        >
          <video
            src={videoUrl}
            autoPlay
            loop
            muted
            playsInline
            className="h-full w-full object-cover"
          />
          <span className="pointer-events-none absolute bottom-3 left-3 rounded-md border border-ink bg-bone px-2 py-0.5 font-mono text-[10px] font-bold text-ink">
            PERCEPTUALLY LOSSLESS
          </span>
        </div>

        {/* Vertical Divider Handle */}
        <div
          className="pointer-events-none absolute bottom-0 top-0 w-0.5 bg-signal shadow-[0_0_10px_#FF593D]"
          style={{ left: `${sliderPos}%` }}
        >
          <div className="absolute left-1/2 top-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-ink bg-signal text-white shadow-md">
            <MoveHorizontal className="h-4 w-4" />
          </div>
        </div>
      </div>

      <input
        type="range"
        min={0}
        max={100}
        value={sliderPos}
        onChange={(e) => setSliderPos(Number(e.target.value))}
        aria-label="Forensic comparison slider"
        className="mt-3 w-full cursor-pointer accent-signal"
      />
    </div>
  );
}
