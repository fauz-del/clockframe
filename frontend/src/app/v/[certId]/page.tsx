import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Fingerprint,
  Film,
  Hash,
  ShieldCheck,
  User,
} from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import { fetchCertificate } from "@/lib/api";

interface CertificatePageProps {
  params: Promise<{ certId: string }>;
}

function formatDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  });
}

async function CertificateRecord({
  params,
}: {
  params: Promise<{ certId: string }>;
}) {
  const { certId } = await params;
  const cert = await fetchCertificate(certId);

  if (!cert) {
    notFound();
  }

  return (
    <div className="editorial-card p-6 sm:p-10">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#181615] pb-6">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center border border-[#181615] bg-[#181615] text-[#D9F99D]">
            <ShieldCheck className="h-7 w-7" />
          </div>
          <div>
            <div className="inline-flex items-center gap-1.5 border border-[#181615] bg-[#D9F99D] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#181615]">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#1E40AF]" />
              VERIFIED PROVENANCE RECORD
            </div>
            <h1 className="mt-2 font-serif text-3xl text-[#181615] sm:text-4xl">
              CloakFrame Ownership Certificate
            </h1>
          </div>
        </div>

        <div className="border border-[#181615] bg-[#F4F1EA] px-3.5 py-2 font-mono text-xs">
          <span className="text-[#181615]/60">CERT ID: </span>
          <span className="font-bold text-[#1E40AF]">{cert.cert_id}</span>
        </div>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="border border-[#181615] bg-[#F4F1EA] p-4">
          <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase text-[#181615]/65">
            <User className="h-3.5 w-3.5 text-[#1E40AF]" />
            Verified Creator
          </div>
          <p className="mt-1.5 font-mono text-base font-bold text-[#181615]">
            {cert.creator_handle}
          </p>
        </div>

        <div className="border border-[#181615] bg-[#F4F1EA] p-4">
          <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase text-[#181615]/65">
            <Calendar className="h-3.5 w-3.5 text-[#1E40AF]" />
            Protected Timestamp (UTC)
          </div>
          <p className="mt-1.5 font-mono text-sm font-bold text-[#181615]">
            {formatDate(cert.created_at)}
          </p>
        </div>

        <div className="border border-[#181615] bg-[#F4F1EA] p-4">
          <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase text-[#181615]/65">
            <ShieldCheck className="h-3.5 w-3.5 text-[#1E40AF]" />
            Perturbation Strength
          </div>
          <p className="mt-1.5 font-mono text-sm font-bold uppercase text-[#181615]">
            {cert.strength}
          </p>
        </div>

        <div className="border border-[#181615] bg-[#F4F1EA] p-4">
          <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase text-[#181615]/65">
            <Film className="h-3.5 w-3.5 text-[#1E40AF]" />
            Original Media Spec
          </div>
          <p className="mt-1.5 truncate font-mono text-xs font-bold text-[#181615]">
            {cert.original_filename} ({cert.duration_sec}s)
          </p>
        </div>
      </div>

      <div className="mt-4 space-y-3 border border-[#181615] bg-[#F4F1EA] p-4">
        <div>
          <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase text-[#181615]/65">
            <Fingerprint className="h-3.5 w-3.5 text-[#1E40AF]" />
            Embedded 2D-DCT Watermark Bits (64-bit)
          </div>
          <p className="mt-1 break-all font-mono text-xs font-semibold text-[#181615]">
            {cert.watermark_bits}
          </p>
        </div>

        <div className="border-t border-[#181615]/20 pt-3">
          <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase text-[#181615]/65">
            <Hash className="h-3.5 w-3.5 text-[#1E40AF]" />
            Shielded Video SHA-256 Digest
          </div>
          <p className="mt-1 break-all font-mono text-xs text-[#181615]/80">
            {cert.sha256_hash}
          </p>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#181615] pt-5">
        <p className="font-mono text-xs text-[#181615]/70">
          Forensic audit record stored by CloakFrame. Video files are purged
          after processing.
        </p>

        <Link
          href="/verify"
          className="border border-[#181615] bg-[#181615] px-4 py-2 font-mono text-xs font-bold uppercase text-[#D9F99D] transition hover:bg-[#1E40AF] hover:text-white"
        >
          Verify a Video File →
        </Link>
      </div>
    </div>
  );
}

export default function CertificatePage({ params }: CertificatePageProps) {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-14 sm:px-8">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-2 font-mono text-xs font-bold uppercase text-[#181615]/75 transition hover:text-[#1E40AF]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to CloakFrame Studio
        </Link>

        <Suspense
          fallback={
            <div className="editorial-card p-10 font-mono text-xs uppercase text-[#181615]/70">
              LOADING CRYPTOGRAPHIC CERTIFICATE RECORD...
            </div>
          }
        >
          <CertificateRecord params={params} />
        </Suspense>
      </main>
    </div>
  );
}
