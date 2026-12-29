"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const CHAPTERS = [
  {
    title: "You made it",
    clip: "/clips/clip-01.mp4",
    look: "",
    text: [
      "A short video can hold hours of work: the steps you rehearsed, the light you waited for, the take where your face finally did what you meant it to do.",
      "Then you post it. In a second it reaches people you will never meet, and some of them are not there to watch.",
    ],
  },
  {
    title: "A machine takes it",
    clip: "/clips/clip-02.mp4",
    look: "grayscale contrast-125",
    text: [
      "Automated tools can collect public videos in bulk. To them your dance is a set of joint positions, and your smile is a pattern to learn.",
      "Often nobody asks you, pays you or tells you. Your clip can become raw material for a system that makes new videos.",
    ],
  },
  {
    title: "Someone else wears it",
    clip: "/clips/clip-03.mp4",
    look: "hue-rotate-180 saturate-150",
    text: [
      "AI can place your movements on another body, or your face in a scene you never filmed. The copy may sell a product or say something you never would.",
      "This is more than a stolen file. It borrows the trust people have in you, and the person left explaining is you.",
    ],
  },
  {
    title: "Keep your proof",
    clip: "/clips/clip-04.mp4",
    look: "",
    text: [
      "No tool can promise that a public video will never be copied. You can still prepare for the day it is.",
      "CloakFrame adds a hidden ownership mark, issues a certificate for each clip and removes device and location data, so you have something to check against.",
    ],
  },
];

export default function AboutSection() {
  const root = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const line = useRef<SVGPathElement>(null);
  const dot = useRef<SVGCircleElement>(null);

  useEffect(() => {
    const mm = gsap.matchMedia(root);

    // Draws the winding line around the real row positions.
    const build = () => {
      const box = track.current!;
      const rows = Array.from(box.querySelectorAll<HTMLElement>(".row"));
      const w = box.clientWidth;
      const L = 3;
      const R = w - 3;
      let d = `M${L},0`;

      rows.forEach((row, i) => {
        const top = row.offsetTop;
        const end = top + row.offsetHeight;
        const r = Math.min(row.offsetHeight / 2, w < 768 ? 28 : 120);
        const right = i % 2 === 1;
        const x = right ? R : L;
        const inner = right ? R - r : L + r;
        const sweep = right ? 1 : 0;
        if (i > 0) d += ` H${inner} A${r},${r} 0 0 ${sweep} ${x},${top + r}`;
        d += ` V${end - r} A${r},${r} 0 0 ${sweep} ${inner},${end}`;
      });
      d += ` H${w / 2} v60`;

      box.querySelectorAll(".snake").forEach((p) => p.setAttribute("d", d));
    };

    build();

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const path = line.current!;
      const draw = (progress: number) => {
        const length = path.getTotalLength();
        const at = length * progress;
        const point = path.getPointAtLength(at);
        gsap.set(path, { strokeDasharray: length, strokeDashoffset: length - at });
        gsap.set(dot.current, { attr: { cx: point.x, cy: point.y }, opacity: 1 });
      };

      const trigger = ScrollTrigger.create({
        trigger: track.current,
        start: "top 65%",
        end: "bottom 65%",
        onUpdate: (self) => draw(self.progress),
        onRefresh: (self) => draw(self.progress),
      });
      draw(trigger.progress);

      gsap.utils.toArray<HTMLElement>(".row").forEach((row, i) => {
        const tl = gsap.timeline({ scrollTrigger: { trigger: row, start: "top 75%" } });
        tl.from(row.querySelector(".orb"), {
          scale: 0,
          rotation: i % 2 ? 40 : -40,
          duration: 0.9,
          ease: "back.out(1.6)",
        }).from(
          row.querySelectorAll(".line-in"),
          { x: i % 2 ? -40 : 40, autoAlpha: 0, duration: 0.6, stagger: 0.12, ease: "power3.out" },
          "-=0.6"
        );
      });

      return () => gsap.set([path, dot.current], { clearProps: "all" });
    });

    const observer = new ResizeObserver(() => {
      build();
      ScrollTrigger.refresh();
    });
    observer.observe(track.current!);

    return () => {
      observer.disconnect();
      mm.revert();
    };
  }, []);

  return (
    <section ref={root} id="about" className="scroll-mt-20 overflow-hidden border-b border-ink/15 bg-bone py-24 sm:py-32">
      <div className="mx-auto max-w-[1100px] px-4 sm:px-10">
        <header className="mx-auto mb-16 max-w-2xl text-center">
          <h2 className="font-serif text-5xl leading-[1.05] text-ink sm:text-6xl">
            Who owns the way you move?
          </h2>
          <p className="mt-4 text-lg text-ink/70">
            A short essay on AI, stolen video and the people in the frame.
          </p>
        </header>

        <div ref={track} className="relative pb-16">
          <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" fill="none">
            <path className="snake" stroke="#171717" strokeOpacity="0.15" strokeWidth="2" />
            <path ref={line} className="snake" stroke="#FF593D" strokeWidth="5" strokeLinecap="round" />
            <circle ref={dot} r="10" fill="#171717" stroke="#FF593D" strokeWidth="4" opacity="0" />
          </svg>

          <ol>
            {CHAPTERS.map((c, i) => (
              <li
                key={c.title}
                className={`row relative flex flex-col items-center gap-8 px-6 py-12 md:gap-14 md:px-16 ${
                  i % 2 ? "md:flex-row-reverse" : "md:flex-row"
                }`}
              >
                <div className="orb h-52 w-52 shrink-0 overflow-hidden rounded-full border-8 border-signal bg-signal shadow-[6px_6px_0px_#171717] lg:h-72 lg:w-72">
                  <video src={c.clip} autoPlay loop muted playsInline preload="metadata" aria-hidden="true" className={`h-full w-full object-cover ${c.look}`} />
                </div>

                <article className="max-w-md">
                  <h3 className="line-in flex items-baseline gap-4 text-2xl font-bold text-ink lg:text-3xl">
                    <span className="font-serif text-5xl text-signal">{i + 1}</span>
                    {c.title}
                  </h3>
                  {c.text.map((p) => (
                    <p key={p} className="line-in mt-4 leading-relaxed text-ink/80">
                      {p}
                    </p>
                  ))}
                </article>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}