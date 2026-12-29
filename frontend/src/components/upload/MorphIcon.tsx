"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { MorphSVGPlugin } from "gsap/MorphSVGPlugin";

gsap.registerPlugin(MorphSVGPlugin);

const SHAPES = {
  idle: { outline: "M4 2H14L20 8V22H4Z", mark: "M10 11L15 14.5L10 18Z" },
  processing: { outline: "M12 2A10 10 0 1 1 11.99 2Z", mark: "M8 12L12 8L16 12M12 8V16" },
  complete: { outline: "M12 2A10 10 0 1 1 11.99 2Z", mark: "M7 12L10.5 15.5L17 9" },
};

export default function MorphIcon({ stage, dragging }: { stage: keyof typeof SHAPES; dragging: boolean }) {
  const outline = useRef<SVGPathElement>(null);
  const mark = useRef<SVGPathElement>(null);

  useEffect(() => {
    const speed = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 0.7;
    const done = stage === "complete";
    gsap.to(outline.current, { morphSVG: SHAPES[stage].outline, fill: done ? "#FF593D" : "#FFFFFF", stroke: done ? "#FF593D" : "#171717", duration: speed, ease: "power3.inOut" });
    gsap.to(mark.current, { morphSVG: SHAPES[stage].mark, stroke: done ? "#FFFFFF" : "#FF593D", duration: speed, ease: "back.out(1.6)" });
  }, [stage]);

  return (
    <div className={`relative mx-auto mb-6 h-24 w-24 transition-transform duration-300 ${dragging ? "scale-125 -rotate-6" : ""}`}>
      {stage === "processing" && <span className="absolute -inset-2 animate-spin rounded-full border-2 border-transparent border-t-signal motion-reduce:animate-none" />}
      <svg viewBox="0 0 24 24" className="h-full w-full" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path ref={outline} d={SHAPES.idle.outline} fill="#FFFFFF" stroke="#171717" />
        <path ref={mark} d={SHAPES.idle.mark} fill="none" stroke="#FF593D" />
      </svg>
    </div>
  );
}
