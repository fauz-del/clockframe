import { FileCheck, Timer, Waves } from "lucide-react";
import DropzoneMorph from "./DropzoneMorph";

const NOTES = [
  { Icon: Timer, title: "Temporary files", text: "Your upload is processed, then cleared from the server." },
  { Icon: Waves, title: "Hidden mark", text: "Re-compression or heavy edits can weaken it, so test your export." },
  { Icon: FileCheck, title: "Your certificate", text: "Each protected clip gets an ID and a SHA-256 fingerprint." },
];

export default function UploadSection() {
  return (
    <section id="upload" className="scroll-mt-16 px-4 py-24 text-ink sm:px-10">
      <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[2fr_3fr]">
        <div className="self-start lg:sticky lg:top-24">
          <h2 className="font-serif text-5xl leading-tight">Mark it before you post it.</h2>
          <p className="mt-4 text-lg text-ink/70">Drop in a clip of up to 15 seconds and download your marked copy.</p>
          <ul className="mt-10 space-y-6">
            {NOTES.map(({ Icon, title, text }) => (
              <li key={title} className="flex gap-4">
                <Icon className="h-6 w-6 shrink-0 text-signal" />
                <div><p className="font-bold">{title}</p><p className="text-ink/70">{text}</p></div>
              </li>
            ))}
          </ul>
        </div>
        <DropzoneMorph />
      </div>
    </section>
  );
}
