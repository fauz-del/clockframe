import { ArrowDown, Fingerprint, FileCheck, MapPinOff, Upload } from "lucide-react";
import { CARDS, CardVideo } from "./cards";

const FACTS = [
  { Icon: Fingerprint, text: "Hidden ownership mark" },
  { Icon: FileCheck, text: "A certificate for each clip" },
  { Icon: MapPinOff, text: "Device and location data removed" },
];

const FACES = [
  {
    src: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop&crop=faces",
    alt: "Creator portrait 1",
  },
  {
    src: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&h=200&fit=crop&crop=faces",
    alt: "Creator portrait 2",
  },
  {
    src: "https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=200&h=200&fit=crop&crop=faces",
    alt: "Creator portrait 3",
  },
  {
    src: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=200&h=200&fit=crop&crop=faces",
    alt: "Creator portrait 4",
  },
];


export default function Hero({ aiView }: { aiView: boolean }) {
  return (
    <section id="home" className="relative flex min-h-[calc(100svh-4rem)] flex-col px-4 pb-8 sm:px-10">
      <div className="relative flex min-h-[420px] flex-1 items-center justify-center">
        <h1
  aria-label="Your Motion"
  className="relative z-10 w-full max-w-[1300px] select-none"
>
  {/* Desktop and tablet */}
  <svg
    viewBox="0 0 1200 320"
    className="hidden h-auto w-full overflow-visible md:block"
    aria-hidden="true"
  >
    <defs>
      <path
        id="heroFullCurve"
        d="M 40,260 Q 600,90 1160,260"
        fill="none"
      />
    </defs>

    <text
      fontSize="180"
      className="font-sans font-bold uppercase tracking-tighter"
    >
      <textPath
        href="#heroFullCurve"
        startOffset="50%"
        textAnchor="middle"
      >
        <tspan className="fill-ink">Your </tspan>
        <tspan className="fill-signal">Motion</tspan>
      </textPath>
    </text>
  </svg>

  {/* Mobile */}
  <svg
    viewBox="0 0 600 390"
    className="h-auto w-full overflow-visible md:hidden"
    aria-hidden="true"
  >
    <defs>
      <path
        id="mobileTopCurve"
        d="M 20,160 Q 300,85 580,160"
        fill="none"
      />
      <path
        id="mobileBottomCurve"
        d="M 20,340 Q 300,265 580,340"
        fill="none"
      />
    </defs>

    <text
      fontSize="165"
      className="font-sans font-bold uppercase tracking-tighter"
    >
      <textPath
        href="#mobileTopCurve"
        startOffset="50%"
        textAnchor="middle"
        className="fill-ink"
      >
        Your
      </textPath>
    </text>

    <text
      fontSize="155"
      className="font-sans font-bold uppercase tracking-tighter"
    >
      <textPath
        href="#mobileBottomCurve"
        startOffset="50%"
        textAnchor="middle"
        className="fill-signal"
      >
        Motion
      </textPath>
    </text>
  </svg>
</h1>


        <div className="deck absolute inset-0 z-20 m-auto aspect-[3/4] h-[clamp(240px,46svh,420px)]">
          {CARDS.map((c) => (
            <div key={c.src} className="deck-card absolute inset-0 overflow-hidden rounded-2xl border-4 border-white bg-ink shadow-2xl">
              <CardVideo src={c.src} aiView={aiView} />
            </div>
          ))}
        </div>
      </div>

      <div className="mx-auto mb-10 max-w-lg text-center lg:mb-14">
        <h2 className="font-serif text-5xl text-ink">Post it. Keep it yours.</h2>
        <p className="mt-2 text-2xl text-ink/70">
          Mark your video before you share it, so you have something to check when it shows up elsewhere.
        </p>
        <div className="mt-5 flex justify-center gap-3 text-sm font-bold">
          <a
            href="#upload"
            className="group inline-flex items-center gap-2 rounded-full border border-ink bg-signal px-6 py-3 text-ink shadow-[3px_3px_0px_#171717] transition-all duration-200 ease-out hover:scale-105 hover:bg-ink hover:text-bone hover:shadow-[5px_5px_0px_#FF593D] active:scale-95"
          >
            Protect a video
            <Upload className="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5" />
          </a>
          <a
            href="#explore"
            className="group inline-flex items-center gap-2 rounded-full border border-ink bg-bone px-6 py-3 text-ink transition-all duration-200 ease-out hover:scale-105 hover:bg-ink hover:text-bone hover:shadow-[4px_4px_0px_#FF593D] active:scale-95"
          >
            Explore
            <ArrowDown className="h-4 w-4 transition-transform duration-200 group-hover:translate-y-0.5" />
          </a>
        </div>
      </div>

      <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end lg:gap-12">
        <div className="flex items-center gap-5 lg:gap-6">
          <div className="flex -space-x-5 lg:-space-x-6">
            {FACES.map((face) => (
              <img
               key={face.src}
               src={face.src}
               alt={face.alt}
               className="h-10 w-10 rounded-full border-2 border-bone object-cover md:h-13 md:w-13 lg:h-15 lg:w-15 xl:h-20 xl:w-20"
               />
             ))}
          </div>

          <p className="text-sm leading-tight text-ink md:text-base lg:text-lg">
          <span className="block text-xl font-bold md:text-2xl lg:text-3xl xl:text-4xl">
            For creators
          </span>
            who film themselves
          </p>
        </div>

        <ul className="space-y-2 text-sm text-ink md:text-base lg:space-y-3 lg:text-lg">
          {FACTS.map(({ Icon, text }) => (
            <li key={text} className="flex items-center gap-3">
            <Icon className="h-4 w-4 shrink-0 text-signal md:h-5 md:w-5 lg:h-6 lg:w-6" />
            {text}
          </li>
          ))}
       </ul>
     </div>
    </section>
  );
}

