"use client";

import { useState } from "react";
import Link from "next/link";
import {
  SearchCheck,
  Upload,
  ShieldCheck,
  ShieldX,
  ExternalLink,
} from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import { verifyClipFile, VerifyScanResponse } from "@/lib/api";

export default function VerifyPage() {
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState<VerifyScanResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleScan = async (file?: File) => {
    if (!file) return;
    setScanning(true);
    setScanResult(null);
    setError(null);

    try {
      const res = await verifyClipFile(file);
      setScanResult(res);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Scan failed.");
    } finally {
      setScanning(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12 sm:px-6">
        <div className="glass-card rounded-2xl p-6 shadow-2xl sm:p-8">
          <div className="flex items-center gap-2 font-mono text-xs text-[#00F5D4]">
            <SearchCheck className="h-4 w-4" />
            <span>[ DCT FREQUENCY &amp; PROVENANCE SCANNER ]</span>
          </div>

          <h1 className="mt-2 text-2xl font-bold text-white">
            Verify Suspect Video Ownership
          </h1>
          <p className="mt-1.5 text-sm text-zinc-400">
            Upload a downloaded Reel, TikTok, or Short to extract its 8x8 YCbCr
            DCT frequency blocks and verify original authorship.
          </p>

          <label className="mt-6 flex min-h-[200px] cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-white/15 bg-[#09090B]/80 p-6 text-center transition hover:border-[#00F5D4]/60">
            <Upload className="h-7 w-7 text-[#00F5D4]" />
            <span className="mt-3 text-sm font-semibold text-white">
              {scanning
                ? "Extracting 8x8 DCT frequency blocks..."
                : "Select a video file to inspect"}
            </span>
            <span className="mt-1 font-mono text-[11px] text-zinc-500">
              BEST RESULTS WITH THE ORIGINAL DOWNLOAD
            </span>
            <input
              type="file"
              accept="video/mp4,video/quicktime"
              className="hidden"
              onChange={(e) => handleScan(e.target.files?.[0])}
            />
          </label>

          {error && (
            <p className="mt-4 font-mono text-xs text-[#FF4D6D]">{error}</p>
          )}

          {scanResult && scanResult.matched && scanResult.certificate && (
            <div className="mt-6 rounded-xl border border-[#00F5D4]/40 bg-[#00F5D4]/10 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-bold text-[#00F5D4]">
                  <ShieldCheck className="h-5 w-5" />
                  <span>
                    Watermark Signature Recovered ({scanResult.confidence}% Bit Match)
                  </span>
                </div>
                <Link
                  href={`/v/${scanResult.certificate.cert_id}`}
                  className="inline-flex items-center gap-1 font-mono text-xs text-[#00F5D4] hover:underline"
                >
                  View Certificate <ExternalLink className="h-3 w-3" />
                </Link>
              </div>
              <p className="mt-2 font-mono text-xs text-zinc-200">
                Certificate ID: <strong>{scanResult.certificate.cert_id}</strong> •
                Owner: <strong>{scanResult.certificate.creator_handle}</strong>
              </p>
              <p className="mt-1 font-mono text-[11px] text-zinc-400">
                Frames Scanned: {scanResult.frames_scanned}
              </p>
            </div>
          )}

          {scanResult && !scanResult.matched && (
            <div className="mt-6 rounded-xl border border-[#FF4D6D]/40 bg-[#FF4D6D]/10 p-4">
              <div className="flex items-center gap-2 text-sm font-bold text-[#FF4D6D]">
                <ShieldX className="h-5 w-5" />
                <span>
                  No CloakFrame Watermark Detected (Peak Match: {scanResult.confidence}%)
                </span>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
