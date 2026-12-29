"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { CARDS } from "./cards";
import Hero from "./Hero";
import Explore from "../explore/Explore";

gsap.registerPlugin(ScrollTrigger);

function centre(el: HTMLElement) {
  let x = el.offsetWidth / 2;
  let y = el.offsetHeight / 2;
  for (let n: HTMLElement | null = el; n; n = n.offsetParent as HTMLElement | null) {
    x += n.offsetLeft;
    y += n.offsetTop;
  }
  return { x, y };
}

export default function HomeStory() {
  const root = useRef<HTMLDivElement>(null);
  const [aiView, setAiView] = useState(false);

  useEffect(() => {
    const ctx = gsap.context((self) => {
      const q = self.selector!;
      const deck: HTMLElement = q(".deck")[0];
      const cards: HTMLElement[] = q(".deck-card");
      const slots: HTMLElement[] = q(".slot");
      cards.forEach((card, i) => gsap.set(card, CARDS[i].stack));
      const mm = gsap.matchMedia();

      mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: "#home",
            start: "top top+=80",
            endTrigger: "#explore",
            end: "top top+=80",
            scrub: 1,
            invalidateOnRefresh: true,
           },
        });

        cards.forEach((card, i) => {
          tl.fromTo(
            card,
            { ...CARDS[i].stack, scale: 1 },
            {
              x: () => centre(slots[i]).x - centre(deck).x,
              y: () => centre(slots[i]).y - centre(deck).y,
              rotation: CARDS[i].tilt,
              scale: () => slots[i].offsetWidth / deck.offsetWidth,
              duration: 1,
            },
            i * 0.06
          );
        });

        tl.fromTo(
          ".wave",
          { clipPath: "inset(0% 100% 0% 0%)" },
          { clipPath: "inset(0% 0% 0% 0%)", ease: "none", duration: 1 },
          0.25
        );
      });
    }, root);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={root} className="relative">
      <svg className="pointer-events-none absolute h-0 w-0" aria-hidden="true">
        <filter id="cloakDistort">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.015 0.07"
            numOctaves="2"
            seed="5"
            result="noise"
          />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="26" />
        </filter>
      </svg>
      <Hero aiView={aiView} />
      <Explore aiView={aiView} onToggle={() => setAiView((v) => !v)} />
    </div>
  );
}
