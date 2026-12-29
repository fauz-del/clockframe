"use client";

import { useState } from "react";
import { Eye, ScanEye, ShieldCheck, Sparkles, Layers, Smartphone } from "lucide-react";
import { CARDS, CardVideo } from "../home/cards";

const CAPTIONS = [
  ["01 // BEHIND THE CAMERA", "Your setup and your shots"],
  ["02 // DANCE & MOVEMENT", "Choreography you practised"],
  ["03 // CRAFT & PROCESS", "The work of your hands"],
  ["04 // TRAVEL & LIFESTYLE", "Moments only you captured"],
];

const PILLS = [
  { label: "Social uploads", Icon: Smartphone, detail: "A frequency-domain mark, designed to hold up after re-compression. Test your own export." },
  { label: "Edge jitter", Icon: Layers, detail: "Small changes along edges, intended to make automated motion analysis harder." },
  { label: "Metadata scrub", Icon: ShieldCheck, detail: "Removes device and location data and links a certificate to your handle." },
  { label: "Easy on the eye", Icon: Sparkles, detail: "Changes are kept subtle. Watch your copy before you post it." },
];

const WAVE =
  "M-40 470 C10 360 60 210 150 230 S210 530 340 530 S500 180 660 180 S780 540 950 540 S1150 210 1310 220 S1440 300 1490 370";

export default function Explore({ aiView, onToggle }: { aiView: boolean; onToggle: () => void }) {
  const [active, setActive] = useState(PILLS[0]);

  return (
    <section
      id="explore"
      className="relative scroll-mt-16 overflow-hidden border-y border-ink/15 px-4 py-16 sm:px-10 lg:h-[max(calc(100svh-4rem),960px)] lg:p-0"
    >
      <svg className="wave pointer-events-none absolute inset-0 hidden h-full w-full lg:block" viewBox="0 0 1440 640" preserveAspectRatio="none" fill="none" aria-hidden="true">
        <path d={WAVE} className="stroke-ink [stroke-width:40px] xl:[stroke-width:56px]" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </svg>

      <div className="relative z-10 max-w-xl lg:absolute lg:right-10 lg:top-10 lg:max-w-[320px] lg:text-right xl:max-w-[420px]">
        <span className="inline-block rounded-full border border-ink bg-white px-3 py-1 font-mono text-xs font-bold uppercase tracking-widest text-signal shadow-[2px_2px_0px_#171717]">
          Explore
        </span>
        <h2 className="mt-4 font-serif text-4xl leading-[1.05] text-ink sm:text-5xl xl:text-6xl">
          Your moves, <span className="italic text-signal">your name</span> on them.
        </h2>
        <p className="mt-4 text-base text-ink/75 xl:text-lg">
          You plan it, film it and edit it. Mark it before it starts travelling.
        </p>
        <button
          type="button"
          onClick={onToggle}
          aria-pressed={aiView}
          className={`mt-5 inline-flex cursor-pointer items-center gap-2.5 rounded-full border border-ink px-5 py-3 text-sm font-bold shadow-[3px_3px_0px_#171717] transition hover:-translate-y-0.5 active:scale-95 ${aiView ? "bg-signal text-ink" : "bg-white text-ink"}`}
        >
          {aiView ? <ScanEye className="h-4 w-4" /> : <Eye className="h-4 w-4 text-signal" />}
          {aiView ? "Distorted view (illustration)" : "Normal playback"}
        </button>
      </div>

      <div className="relative mt-10 lg:static lg:mt-0">
        <svg className="pointer-events-none absolute inset-x-[-2.5rem] top-1/4 h-1/2 w-[calc(100%+5rem)] lg:hidden" viewBox="0 0 1440 640" preserveAspectRatio="none" fill="none" aria-hidden="true">
          <path d={WAVE} className="stroke-ink" strokeWidth="22" vectorEffect="non-scaling-stroke" />
        </svg>

                <div className="relative -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-5 overflow-x-auto px-4 pb-4 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-8 sm:overflow-visible sm:px-0 lg:contents">
          {CARDS.map((c, i) => (
            <div
              key={c.src}
              className={`slot group w-[82%] shrink-0 snap-start sm:w-auto lg:absolute lg:h-[clamp(280px,24vw,360px)] lg:w-[clamp(210px,18vw,270px)] ${c.place}`}
            >
              <div className="aspect-[3/4] overflow-hidden rounded-2xl border-2 border-ink bg-ink shadow-[4px_4px_0px_#171717] lg:h-full lg:motion-safe:hidden">
                <CardVideo src={c.src} aiView={aiView} />
              </div>
              <div className="mt-4 rounded-xl border border-ink bg-white p-3.5 shadow-[4px_4px_0px_#171717] transition-transform group-hover:-translate-y-1 lg:absolute lg:left-0 lg:top-full lg:w-full">
                <p className="font-mono text-[10px] font-bold tracking-wider text-signal">{CAPTIONS[i][0]}</p>
                <p className="mt-1 text-sm font-bold leading-snug text-ink">{CAPTIONS[i][1]}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="relative z-10 mt-10 max-w-lg lg:absolute lg:bottom-8 lg:left-10 lg:mt-0 lg:max-w-[440px]">
        <div aria-live="polite" className="mb-3 min-h-[88px] rounded-xl border border-ink bg-white px-4 py-3 shadow-[3px_3px_0px_#171717]">
          <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-signal">{active.label}</p>
          <p className="mt-1 text-sm text-ink/80">{active.detail}</p>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          {PILLS.map((pill) => (
            <button
              key={pill.label}
              type="button"
              onClick={() => setActive(pill)}
              aria-pressed={active.label === pill.label}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-ink px-3.5 py-2 font-mono text-xs font-bold transition active:scale-95 ${active.label === pill.label ? "bg-ink text-bone" : "bg-bone text-ink hover:bg-white"}`}
            >
              <pill.Icon className="h-3.5 w-3.5 shrink-0" />
              {pill.label}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}