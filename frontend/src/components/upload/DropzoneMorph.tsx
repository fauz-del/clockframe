
"use client";

import { useEffect, useRef, useState } from "react";
import MorphIcon from "./MorphIcon";
import {
  Download,
  Copy,
  Check,
  RotateCcw,
  AlertCircle,
  ExternalLink,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";

import {
  processVideoWithShield,
  type ShieldJobResult,
  type ShieldStrength,
} from "@/lib/api";

type StudioState = "idle" | "processing" | "complete";


const MAX_FILE_SIZE = 50 * 1024 * 1024;
const MAX_DURATION = 15;

const ACCEPTED_TYPES = [
  "video/mp4",
  "video/quicktime",
  "video/webm",
];

const ACCEPTED_EXTENSIONS = [".mp4", ".mov", ".webm"];

// --------------------------------------------------
// VIDEO VALIDATION
// --------------------------------------------------

function validateVideoDuration(file: File): Promise<void> {
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    const objectUrl = URL.createObjectURL(file);

    const cleanup = () => {
      URL.revokeObjectURL(objectUrl);
      video.removeAttribute("src");
      video.load();
    };

    video.preload = "metadata";

    video.onloadedmetadata = () => {
      const duration = video.duration;
      cleanup();

      if (!Number.isFinite(duration)) {
        reject(new Error("Could not read the video duration."));
        return;
      }

      if (duration > MAX_DURATION) {
        reject(
          new Error(
            `Your video is ${Math.ceil(duration)} seconds long. Maximum allowed duration is ${MAX_DURATION} seconds.`
          )
        );
        return;
      }

      resolve();
    };

    video.onerror = () => {
      cleanup();
      reject(
        new Error("Could not read this video. Try another file.")
      );
    };

    video.src = objectUrl;
  });
}

// --------------------------------------------------
// MAIN COMPONENT
// --------------------------------------------------

export default function DropzoneMorph() {
  const [studioState, setStudioState] = useState<StudioState>("idle");

  const [creatorHandle, setCreatorHandle] = useState("");
  const [strength, setStrength] =
    useState<ShieldStrength>("balanced");

  const [isDragging, setIsDragging] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusLog, setStatusLog] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [result, setResult] = useState<ShieldJobResult | null>(null);
  const [copied, setCopied] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const copyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );

  // --------------------------------------------------
  // CLEAN UP DOWNLOAD URL
  // --------------------------------------------------

  useEffect(() => {
    if (!result?.downloadUrl?.startsWith("blob:")) return;

    const downloadUrl = result.downloadUrl;

    return () => {
      URL.revokeObjectURL(downloadUrl);
    };
  }, [result]);

  // --------------------------------------------------
  // GSAP ANIMATIONS
  // --------------------------------------------------

  

  // --------------------------------------------------
  // FILE PROCESSING
  // --------------------------------------------------

  const handleFileSelected = async (file?: File) => {
    if (!file || studioState !== "idle") return;

    setErrorMsg(null);

    const extension = `.${file.name.split(".").pop()?.toLowerCase()}`;

    const hasValidType =
      ACCEPTED_TYPES.includes(file.type) ||
      ACCEPTED_EXTENSIONS.includes(extension);

    if (!hasValidType) {
      setErrorMsg(
        "Unsupported format. Please upload an MP4, MOV, or WEBM video."
      );
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setErrorMsg("File exceeds the 50MB upload limit.");
      return;
    }

    if (file.size === 0) {
      setErrorMsg(
        "This file appears to be empty. Choose another video."
      );
      return;
    }

    try {
      await validateVideoDuration(file);
    } catch (error) {
      setErrorMsg(
        error instanceof Error
          ? error.message
          : "Video validation failed."
      );
      return;
    }

    setResult(null);
    setProgress(8);
    setStatusLog(
      "[00/03] Initializing CloakFrame Signal Pipeline..."
    );
    setStudioState("processing");

    try {
      const jobResult = await processVideoWithShield(
        file,
        creatorHandle,
        strength,
        (pct, message) => {
          setProgress(Math.min(100, Math.max(0, pct)));
          setStatusLog(message);
        }
      );

      setResult(jobResult);
      setProgress(100);
      setStudioState("complete");
    } catch (error: unknown) {
      setErrorMsg(
        error instanceof Error
          ? error.message
          : "Processing failed. Please try again."
      );

      setStudioState("idle");
    }
  };

  // --------------------------------------------------
  // COPY CERTIFICATE LINK
  // --------------------------------------------------

  const handleCopyCertLink = async () => {
    if (!result) return;

    const url = `${window.location.origin}/v/${result.certId}`;

    try {
      await navigator.clipboard.writeText(url);

      setCopied(true);

      if (copyTimeoutRef.current) {
        clearTimeout(copyTimeoutRef.current);
      }

      copyTimeoutRef.current = setTimeout(() => {
        setCopied(false);
        copyTimeoutRef.current = null;
      }, 2000);
    } catch {
      setErrorMsg(
        "Could not copy the certificate link. Check browser permissions."
      );
    }
  };

  // --------------------------------------------------
  // RESET STUDIO
  // --------------------------------------------------

  const handleReset = () => {
    if (copyTimeoutRef.current) {
      clearTimeout(copyTimeoutRef.current);
      copyTimeoutRef.current = null;
    }

    setResult(null);
    setProgress(0);
    setStatusLog("");
    setErrorMsg(null);
    setCopied(false);
    setIsDragging(false);
    setStudioState("idle");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // --------------------------------------------------
  // OPEN FILE PICKER
  // --------------------------------------------------

  const openFilePicker = () => {
    if (studioState === "idle") {
      fileInputRef.current?.click();
    }
  };

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <div
      ref={containerRef}
      className="rounded-2xl border border-ink bg-white p-5 shadow-[6px_6px_0px_#171717] sm:p-8"
    >
      {/* HEADER */}

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-ink/15 pb-4">
        <div>
          <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-signal">
            [ 3-LAYER PROTECTION STUDIO ]
          </span>

          <h3 className="mt-1 text-xl font-bold text-ink">
            Pre-Upload Video Shielding
          </h3>
        </div>

        <span className="rounded-full border border-ink bg-bone px-3 py-1 font-mono text-[11px] font-bold text-ink">
          STATUS: {studioState.toUpperCase()}
        </span>
      </div>

      <MorphIcon stage={studioState} dragging={isDragging} />

      {errorMsg && (
        <div
          role="alert"
          className="mb-5 flex items-center gap-2.5 rounded-xl border border-ink bg-signal/15 px-4 py-3 text-xs font-medium text-ink"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-signal" />

          <span>{errorMsg}</span>
        </div>
      )}

      {/* ==========================================
          STATE 1: IDLE / FILE UPLOAD
      ========================================== */}

      {studioState === "idle" && (
        <div>
          {/* DROPZONE */}

          <div
            role="button"
            tabIndex={0}
            aria-label="Choose or drop a video file"
            onClick={openFilePicker}
            onKeyDown={(event) => {
              if (
                event.key === "Enter" ||
                event.key === " "
              ) {
                event.preventDefault();
                openFilePicker();
              }
            }}
            onDragOver={(event) => {
              event.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={(event) => {
              if (
                !event.currentTarget.contains(
                  event.relatedTarget as Node
                )
              ) {
                setIsDragging(false);
              }
            }}
            onDrop={(event) => {
              event.preventDefault();
              setIsDragging(false);

              handleFileSelected(
                event.dataTransfer.files?.[0]
              );
            }}
            className={`relative flex min-h-[250px] cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition ${
              isDragging
                ? "border-signal bg-signal/10"
                : "border-ink/30 bg-bone/70 hover:border-signal hover:bg-bone"
            }`}
          >
            {/* CORNER RETICLES */}

            <span className="reticle-corner pointer-events-none absolute left-3 top-3 h-4 w-4 border-l-2 border-t-2 border-signal" />

            <span className="reticle-corner pointer-events-none absolute right-3 top-3 h-4 w-4 border-r-2 border-t-2 border-signal" />

            <span className="reticle-corner pointer-events-none absolute bottom-3 left-3 h-4 w-4 border-b-2 border-l-2 border-signal" />

            <span className="reticle-corner pointer-events-none absolute bottom-3 right-3 h-4 w-4 border-b-2 border-r-2 border-signal" />

            

            <p className="mt-4 text-base font-bold text-ink">
              Drop your raw Reel, TikTok, or Short here
            </p>

            <p className="mt-1 text-xs text-ink/70">
              or click to browse from your device
            </p>

            {/* FILE REQUIREMENTS */}

            <div className="mt-5 flex flex-wrap justify-center gap-2 font-mono text-[11px] font-bold text-ink/60">
              <span>MP4 / MOV / WEBM</span>
              <span>•</span>
              <span>MAX 15 SEC</span>
              <span>•</span>
              <span>50 MB LIMIT</span>
            </div>

            {/* FILE INPUT */}

            <input
              ref={fileInputRef}
              type="file"
              accept="video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm"
              className="hidden"
              onClick={(event) => event.stopPropagation()}
              onChange={(event) => {
                const file = event.target.files?.[0];

                event.target.value = "";

                handleFileSelected(file);
              }}
            />
          </div>

          {/* CREATOR HANDLE */}

          <div className="mt-6">
            <label
              htmlFor="creator-handle"
              className="mb-2 block font-mono text-[11px] font-bold uppercase tracking-wider text-ink"
            >
              Creator Handle
              <span className="ml-2 font-normal text-ink/50">
                (Optional)
              </span>
            </label>

            <input
              id="creator-handle"
              type="text"
              value={creatorHandle}
              onChange={(event) =>
                setCreatorHandle(event.target.value)
              }
              placeholder="@yourhandle"
              maxLength={100}
              className="w-full rounded-xl border border-ink bg-bone px-3.5 py-2.5 font-mono text-xs text-ink placeholder-ink/40 focus:border-signal focus:bg-white focus:outline-none"
            />
          </div>

          {/* PERTURBATION STRENGTH */}

          <div className="mt-5">
            <label className="mb-2 block font-mono text-[11px] font-bold uppercase tracking-wider text-ink">
              Perturbation Strength
            </label>

            <div className="grid grid-cols-3 rounded-xl border border-ink/20 bg-bone p-1">
              {(
                ["light", "balanced", "heavy"] as ShieldStrength[]
              ).map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => setStrength(level)}
                  aria-pressed={strength === level}
                  className={`cursor-pointer rounded-lg py-2 font-mono text-xs font-bold capitalize transition ${
                    strength === level
                      ? "bg-ink text-bone shadow-sm"
                      : "text-ink/70 hover:text-signal"
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>

            <p className="mt-2 text-[11px] text-ink/50">
              Choose how strongly the protection pipeline modifies
              your video.
            </p>
          </div>
        </div>
      )}

      {/* ==========================================
          STATE 2: PROCESSING
      ========================================== */}

      {studioState === "processing" && (
        <div className="flex min-h-[280px] flex-col items-center justify-center rounded-xl border border-ink/20 bg-bone px-6 py-10 text-center">
          

          <h4 className="mt-5 text-lg font-bold text-ink">
            Processing video signal...
          </h4>

          <p className="mt-2 max-w-md font-mono text-xs text-ink/60">
            {statusLog}
          </p>

          {/* PROGRESS BAR */}

          <div
            className="mt-7 h-1.5 w-full max-w-md overflow-hidden rounded-full bg-ink/10"
            role="progressbar"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Video processing progress"
          >
            <div
              className="h-full bg-signal transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className="mt-3 flex w-full max-w-md justify-between font-mono text-[10px] font-bold text-ink/60">
            <span>PROCESSING</span>
            <span>PROGRESS: {progress}%</span>
          </div>

          <p className="mt-5 font-mono text-[10px] text-signal">
            // DO NOT CLOSE TAB
          </p>
        </div>
      )}

      {/* ==========================================
          STATE 3: COMPLETE / CERTIFICATE
      ========================================== */}

      {studioState === "complete" && result && (
        <div className="space-y-5">
          {/* SUCCESS HEADER */}

          <div className="flex flex-col items-center rounded-xl border border-ink bg-bone px-6 py-8 text-center">
            

            <span className="mt-5 font-mono text-[11px] font-bold uppercase tracking-widest text-signal">
              [ PROTECTION SUCCESSFUL ]
            </span>

            <h4 className="mt-2 text-xl font-bold text-ink">
              3-Layer Signal Shield Applied
            </h4>

            <p className="mt-2 break-all text-sm text-ink/60">
              {result.fileName}
            </p>

            <p className="mt-3 font-mono text-[11px] text-ink/60">
              Owner: {result.creatorHandle} • Strength:{" "}
              {result.strength.toUpperCase()}
            </p>

            <button
              type="button"
              onClick={handleReset}
              className="mt-6 inline-flex items-center gap-2 border border-ink bg-white px-4 py-2.5 font-mono text-[11px] font-bold uppercase tracking-wider text-ink transition hover:bg-ink hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Shield Another
            </button>
          </div>

          {/* PUBLIC CERTIFICATE */}

          <div className="rounded-xl border border-ink bg-white p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-signal">
                  PROVENANCE RECORD
                </span>

                <h5 className="mt-1 text-base font-bold text-ink">
                  Public Verification Certificate
                </h5>
              </div>

              <ShieldCheck className="h-6 w-6 shrink-0 text-signal" />
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-ink/15 bg-bone p-3">
              <div className="min-w-0">
                <p className="font-mono text-[10px] text-ink/50">
                  CERTIFICATE ID
                </p>

                <p className="mt-1 break-all font-mono text-xs font-bold text-ink">
                  {result.certId}
                </p>
              </div>

              <Link
                href={`/v/${result.certId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-signal transition hover:text-ink"
              >
                Open Certificate
                <ExternalLink className="h-3 w-3" />
              </Link>
            </div>

            {/* COPY LINK */}

            <button
              type="button"
              onClick={handleCopyCertLink}
              className="mt-3 flex w-full items-center justify-center gap-2 border border-ink bg-ink px-4 py-3 font-mono text-xs font-bold uppercase tracking-wider text-white transition hover:bg-signal"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  Copy Certificate Link
                </>
              )}
            </button>

            {/* HASH */}

            <div className="mt-5 border-t border-ink/15 pt-4">
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-ink/50">
                SHA-256 FINGERPRINT
              </p>

              <p className="mt-2 break-all font-mono text-[10px] leading-relaxed text-ink/70">
                {result.sha256Hash}
              </p>
            </div>
          </div>

          {/* DOWNLOAD */}

          <div className="rounded-xl border border-ink bg-bone p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-ink">
                  Your shielded video is ready.
                </p>

                <p className="mt-1 font-mono text-[10px] text-ink/60">
                  Server temp file auto-purges in 10:00 min.
                </p>
              </div>

              <a
                href={result.downloadUrl}
                download={result.fileName}
                className="inline-flex items-center gap-2 bg-signal px-4 py-3 font-mono text-[11px] font-bold uppercase tracking-wider text-white transition hover:bg-ink"
              >
                <Download className="h-4 w-4" />
                Download MP4
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
