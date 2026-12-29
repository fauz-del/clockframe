import Link from "next/link";
import { Upload } from "lucide-react";

const link =
  "relative inline-block py-1 text-base sm:text-lg font-semibold tracking-tight text-ink transition-all duration-200 hover:-translate-y-0.5 hover:text-signal after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-0 after:bg-signal after:transition-all after:duration-200 hover:after:w-full";

export default function Navbar() {
  return (
    <header className="sticky top-0 z-50 border-b border-ink/10 bg-bone/95 backdrop-blur-sm">
      <nav className="mx-auto grid h-20 max-w-[1440px] grid-cols-[1fr_auto_1fr] items-center px-4 text-ink sm:px-10">
        {/* Left Nav */}
        <div className="flex gap-5 sm:gap-10">
          <Link href="/#home" className={link}>
            Home
          </Link>
          <Link href="/#explore" className={link}>
            Explore
          </Link>
        </div>

        <Link
          href="/"
          className="font-naitheg text-2xl tracking-wide text-ink transition-transform duration-200 hover:scale-105 hover:text-signal sm:text-4xl"
        >
          CloakFrame
        </Link>

        <div className="flex items-center justify-end gap-6 sm:gap-9">
          <Link href="/#about" className={`hidden md:inline-block ${link}`}>
            About
          </Link>
          <Link href="/verify" className={`hidden md:inline-block ${link}`}>
            Verify
          </Link>

          <Link
            href="/#upload"
            className="group inline-flex items-center gap-2.5 rounded-full border border-ink bg-ink px-4 py-2.5 text-sm font-bold text-bone shadow-[3px_3px_0px_#FF593D] transition-all duration-200 hover:scale-105 hover:bg-signal hover:text-ink hover:shadow-[4px_4px_0px_#171717] active:scale-95 sm:px-6 sm:text-base"
          >
            <span className="sr-only sm:not-sr-only">Upload</span>
            <Upload
              className="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5 sm:h-5 sm:w-5"
              aria-hidden="true"
            />
          </Link>
        </div>
      </nav>
    </header>
  );
}
