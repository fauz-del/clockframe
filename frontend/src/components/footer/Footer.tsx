"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowUp, ArrowUpRight, Upload } from "lucide-react";

gsap.registerPlugin(ScrollTrigger);

const LINKS = [
  ["Home", "/#home"],
  ["Explore", "/#explore"],
  ["Upload", "/#upload"],
  ["Verify a clip", "/verify"],
];

export default function Footer() {
  const root = useRef<HTMLElement>(null);
  const yearRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (yearRef.current) yearRef.current.textContent = String(new Date().getFullYear());
  }, []);

  useEffect(() => {
    const mm = gsap.matchMedia(root);

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.from(".foot-rise", {
        y: 40,
        opacity: 0,
        stagger: 0.08,
        duration: 0.8,
        ease: "power3.out",
        scrollTrigger: { trigger: root.current, start: "top 85%" },
      });

      gsap.from(".foot-letter", {
        yPercent: 100,
        stagger: 0.05,
        duration: 0.9,
        ease: "power4.out",
        scrollTrigger: { trigger: ".foot-word", start: "top bottom" },
      });
    });

    return () => mm.revert();
  }, []);

  return (
    <footer ref={root} className="overflow-hidden bg-ink text-bone">
      <div className="mx-auto max-w-[1440px] px-4 pt-20 sm:px-10">
        <div className="flex flex-col justify-between gap-12 md:flex-row md:items-start">
          <div className="foot-rise">
            <h2 className="max-w-lg font-serif text-4xl leading-tight sm:text-6xl">
              Posting something new?
            </h2>
            <Link
              href="/#upload"
              className="mt-8 inline-flex items-center gap-2 rounded-full bg-signal px-6 py-3 font-bold text-ink transition-colors hover:bg-bone"
            >
              Protect a video <Upload className="h-4 w-4" />
            </Link>
          </div>

          <nav aria-label="Footer">
            <ul className="space-y-3">
              {LINKS.map(([label, href]) => (
                <li key={href} className="foot-rise">
                  <Link href={href} className="group inline-flex items-center gap-2 text-2xl transition-colors hover:text-signal">
                    {label}
                    <ArrowUpRight className="h-5 w-5 transition-transform group-hover:-translate-y-1 group-hover:translate-x-1" />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="mt-16 flex items-center justify-between border-t border-bone/15 py-6 text-sm text-bone/60">
          <span>© <span ref={yearRef} /> CloakFrame. Built in Lagos.</span>
          <a href="#home" className="inline-flex items-center gap-2 transition-colors hover:text-signal">
            Back to top <ArrowUp className="h-4 w-4" />
          </a>
        </div>

        <div
          aria-hidden="true"
          className="foot-word flex select-none justify-center overflow-hidden pb-2 text-[17vw] font-bold leading-none tracking-tighter min-[1440px]:text-[245px]"
        >
          {"CloakFrame".split("").map((letter, i) => (
            <span key={i} className="foot-letter inline-block font-naitheg">{letter}</span>
          ))}
        </div>
      </div>
    </footer>
  );
}