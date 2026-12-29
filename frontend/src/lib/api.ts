
export type ShieldStrength = "light" | "balanced" | "heavy";

export interface ShieldJobResult {
  jobId: string;
  certId: string;
  creatorHandle: string;
  strength: ShieldStrength;
  fileName: string;
  sha256Hash: string;
  downloadUrl: string;
  diagnosticUrl?: string;
  timestamp: string;
}

export interface CertificateRecord {
  cert_id: string;
  creator_handle: string;
  sha256_hash: string;
  duration_seconds: number;
  shield_strength: string;
  created_at: string;
}

export interface VerifyScanResponse {
  matched: boolean;
  confidence: number;
  frames_scanned: number;
  certificate: {
    cert_id: string;
    creator_handle: string;
    sha256_hash: string;
    created_at: string;
  } | null;
}

export interface ShieldRequestOptions {
  signal?: AbortSignal;
  maxProcessingTime?: number;
  pollingInterval?: number;
}

// --------------------------------------------------
// API CONFIGURATION
// --------------------------------------------------

export const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000"
).replace(/\/+$/, "");

const REQUEST_TIMEOUT = 15_000;
const UPLOAD_TIMEOUT = 30_000;
const MAX_PROCESSING_TIME = 5 * 60 * 1000;
const POLLING_INTERVAL = 800;

// --------------------------------------------------
// HELPER FUNCTIONS
// --------------------------------------------------

function getApiUrl(path: string): string {
  return new URL(path, `${API_BASE}/`).toString();
}

function getRequiredString(
  value: unknown,
  fieldName: string
): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`Invalid backend response: missing ${fieldName}.`);
  }

  return value;
}

async function getErrorMessage(
  response: Response,
  fallback: string
): Promise<string> {
  try {
    const data = await response.json();

    if (typeof data.detail === "string") {
      return data.detail;
    }

    if (typeof data.message === "string") {
      return data.message;
    }
  } catch {
    // The response did not contain readable JSON.
  }

  return fallback;
}

/**
 * Fetch with a timeout and optional external cancellation.
 */
async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeout = REQUEST_TIMEOUT,
  externalSignal?: AbortSignal
): Promise<Response> {
  const controller = new AbortController();
  let timedOut = false;

  const handleExternalAbort = () => {
    controller.abort();
  };

  if (externalSignal?.aborted) {
    throw new Error("Request was cancelled.");
  }

  externalSignal?.addEventListener("abort", handleExternalAbort, {
    once: true,
  });

  const timeoutId = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeout);

  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
    });
  } catch (error) {
    if (timedOut) {
      throw new Error("The request timed out. Please try again.");
    }

    if (externalSignal?.aborted) {
      throw new Error("Request was cancelled.");
    }

    if (error instanceof Error && error.name === "AbortError") {
      throw new Error("The request was interrupted.");
    }

    throw new Error(
      "Unable to connect to the server. Check your connection and try again."
    );
  } finally {
    clearTimeout(timeoutId);
    externalSignal?.removeEventListener("abort", handleExternalAbort);
  }
}

/**
 * Delay between status checks.
 */
function delay(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new Error("Video processing was cancelled."));
      return;
    }

    const timeoutId = setTimeout(() => {
      signal?.removeEventListener("abort", handleAbort);
      resolve();
    }, ms);

    function handleAbort() {
      clearTimeout(timeoutId);
      reject(new Error("Video processing was cancelled."));
    }

    signal?.addEventListener("abort", handleAbort, {
      once: true,
    });
  });
}

// --------------------------------------------------
// VIDEO SHIELDING
// --------------------------------------------------

export async function processVideoWithShield(
  file: File,
  creatorHandle: string,
  strength: ShieldStrength,
  onProgress: (percent: number, logMessage: string) => void,
  options: ShieldRequestOptions = {}
): Promise<ShieldJobResult> {
  const {
    signal,
    maxProcessingTime = MAX_PROCESSING_TIME,
    pollingInterval = POLLING_INTERVAL,
  } = options;

  if (!file) {
    throw new Error("Please select a video first.");
  }

  

  if (!["light", "balanced", "heavy"].includes(strength)) {
    throw new Error("Invalid shielding strength.");
  }

  if (signal?.aborted) {
    throw new Error("Video processing was cancelled.");
  }

  const formData = new FormData();

  formData.append("file", file);
  formData.append("creator_handle", creatorHandle.trim());
  formData.append("strength", strength);

  onProgress(5, "Uploading video...");

  // Step 1: Submit video to backend.
  const startRes = await fetchWithTimeout(
    getApiUrl("/api/shield"),
    {
      method: "POST",
      body: formData,
    },
    UPLOAD_TIMEOUT,
    signal
  );

  if (!startRes.ok) {
    const message = await getErrorMessage(
      startRes,
      "Failed to upload video."
    );

    throw new Error(message);
  }

  const startData = await startRes.json();

  const jobId = getRequiredString(startData.job_id, "job ID");

  onProgress(10, "Video uploaded. Starting protection...");

  // Step 2: Check processing status.
  const startedAt = Date.now();

  while (Date.now() - startedAt < maxProcessingTime) {
    await delay(pollingInterval, signal);

    const statusRes = await fetchWithTimeout(
      getApiUrl(`/api/status/${encodeURIComponent(jobId)}`),
      {
        method: "GET",
        cache: "no-store",
      },
      REQUEST_TIMEOUT,
      signal
    );

    if (!statusRes.ok) {
      const message = await getErrorMessage(
        statusRes,
        "Lost connection to the processing worker."
      );

      throw new Error(message);
    }

    const data = await statusRes.json();

    if (data.status === "failed") {
      throw new Error(
        typeof data.error_detail === "string"
          ? data.error_detail
          : "Video processing failed."
      );
    }

    const progress =
      typeof data.progress === "number"
        ? Math.min(100, Math.max(0, data.progress))
        : 10;

    const logMessage =
      typeof data.log_message === "string"
        ? data.log_message
        : "Processing video...";

    onProgress(progress, logMessage);

    // Step 3: Return completed result.
    if (data.status === "complete") {
      const completedJobId = getRequiredString(
        data.job_id,
        "completed job ID"
      );

      const certId = getRequiredString(data.cert_id, "certificate ID");
      const resultHandle = getRequiredString(
        data.creator_handle,
        "creator handle"
      );
      const sha256Hash = getRequiredString(
        data.sha256_hash,
        "SHA-256 hash"
      );
      const timestamp = getRequiredString(
        data.timestamp,
        "timestamp"
      );
      const downloadPath = getRequiredString(
        data.download_url,
        "download URL"
      );

      if (!["light", "balanced", "heavy"].includes(data.strength)) {
        throw new Error("Backend returned an invalid shielding strength.");
      }

      return {
        jobId: completedJobId,
        certId,
        creatorHandle: resultHandle,
        strength: data.strength as ShieldStrength,
        fileName: `cloakframe_${completedJobId}.mp4`,
        sha256Hash,
        downloadUrl: getApiUrl(downloadPath),
        diagnosticUrl:
          typeof data.diagnostic_url === "string"
            ? getApiUrl(data.diagnostic_url)
            : undefined,
        timestamp,
      };
    }
    
     if (
      data.status !== "queued" &&
      data.status !== "pending" &&
      data.status !== "processing"
     ) {
     throw new Error("The backend returned an unknown processing status.");
    }
  }

  throw new Error(
    "Video processing took too long. Please try again."
  );
}

export async function fetchCertificate(
  certId: string
): Promise<CertificateRecord | null> {
  const cleanId = certId.trim();
  if (!cleanId) return null;

  try {
    const response = await fetchWithTimeout(
      `${API_BASE}/api/certificates/${encodeURIComponent(cleanId)}`,
      {
        cache: "no-store",
      },
      4_000
    );

    if (!response.ok) {
      return null;
    }

    return (await response.json()) as CertificateRecord;
  } catch {
    return null;
  }
}
