"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ProcessStage } from "./ProcessStage";
import { ScanField } from "./ScanField";
import {
  PROCESS_LIMITS,
  removeBackgroundLocal,
  validateImageFile,
} from "@/lib/remove-bg";

const FLOW = ["Agree", "Place", "Snip", "Save"] as const;

function mapProgressToStep(key: string, current: number, total: number): number {
  const ratio = total > 0 ? current / total : 0;
  const k = key.toLowerCase();
  if (k.includes("prepare")) return 0;
  if (k.includes("fetch") || k.includes("download") || k.includes("model")) {
    return ratio < 0.9 ? 1 : 2;
  }
  if (k.includes("compute") || k.includes("infer") || k.includes("process")) {
    return ratio < 0.5 ? 2 : 3;
  }
  if (k.includes("purify")) return 4;
  if (ratio < 0.2) return 1;
  if (ratio < 0.55) return 2;
  if (ratio < 0.85) return 3;
  return 4;
}

function progressCopy(key: string, percent: number): string {
  const k = key.toLowerCase();
  if (k.includes("prepare")) return "Preparing photo…";
  if (k.includes("fetch") || k.includes("download") || k.includes("model")) {
    return percent < 40 ? "Loading cut model…" : "Model ready on device…";
  }
  if (k.includes("compute") || k.includes("infer") || k.includes("process")) {
    return "Scanning & cutting pixels…";
  }
  if (k.includes("purify")) return "Cleaning edges for a pure cutout…";
  if (k.includes("done")) return "Cut complete.";
  return "Snipping on this device…";
}

function isMobileViewport(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(max-width: 820px)").matches;
}

export function SnipmatStudio() {
  const [year, setYear] = useState("2026");
  const [consent, setConsent] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const [meta, setMeta] = useState<{ w: number; h: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [progressPercent, setProgressPercent] = useState(0);
  const [progressLabel, setProgressLabel] = useState("");
  const [toast, setToast] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [nudge, setNudge] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const consentRef = useRef<HTMLInputElement>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const openingPicker = useRef(false);

  useEffect(() => {
    setYear(String(new Date().getFullYear()));
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    const ms = isMobileViewport() ? 2600 : 3600;
    toastTimer.current = setTimeout(() => setToast(null), ms);
  }, []);

  // Survive unhandled async failures (onnx / wasm) as toasts instead of tab crashes
  useEffect(() => {
    const onRejection = (event: PromiseRejectionEvent) => {
      const reason = event.reason;
      const msg =
        reason instanceof Error
          ? reason.message
          : typeof reason === "string"
            ? reason
            : "";
      const processingRelated =
        /decod|format|mime|onnx|wasm|memory|allocation|imgly|background/i.test(
          msg,
        ) || /Error/.test(String(reason?.name ?? ""));
      if (!processingRelated) return;
      event.preventDefault();
      console.error(reason);
      showToast(
        /decod|format|mime/i.test(msg)
          ? "This image format can't be read. Try JPG or PNG."
          : (msg || "Something went wrong. Try a smaller JPG or PNG.").slice(
              0,
              160,
            ),
      );
      setBusy(false);
    };
    window.addEventListener("unhandledrejection", onRejection);
    return () => window.removeEventListener("unhandledrejection", onRejection);
  }, [showToast]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      if (resultUrl) URL.revokeObjectURL(resultUrl);
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, [previewUrl, resultUrl]);

  const nudgeConsent = () => {
    consentRef.current?.focus();
    setNudge(false);
    // restart the CSS animation on repeat attempts
    window.setTimeout(() => setNudge(true), 30);
  };

  const clearAll = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    if (resultUrl) URL.revokeObjectURL(resultUrl);
    setConsent(false);
    setFile(null);
    setPreviewUrl(null);
    setResultUrl(null);
    setResultBlob(null);
    setMeta(null);
    setBusy(false);
    setStepIndex(0);
    setProgressPercent(0);
    setProgressLabel("");
    setDragOver(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
    showToast("Cleared. Tick consent to place another photo.");
  };

  const acceptFile = async (next: File | undefined | null) => {
    try {
      if (!consent) {
        nudgeConsent();
        showToast("Tick the consent box first, then drop your photo.");
        return;
      }
      if (!next) return;

      const check = await validateImageFile(next);
      if (!check.ok) {
        showToast(check.message);
        if (fileInputRef.current) fileInputRef.current.value = "";
        return;
      }

      if (previewUrl) URL.revokeObjectURL(previewUrl);
      if (resultUrl) URL.revokeObjectURL(resultUrl);
      const url = URL.createObjectURL(next);
      setFile(next);
      setPreviewUrl(url);
      setResultUrl(null);
      setResultBlob(null);
      setMeta({ w: check.width, h: check.height });
      showToast(`Photo ready · ${check.width}×${check.height}. Hit snip to cut.`);
    } catch (err) {
      console.error(err);
      showToast(
        err instanceof Error
          ? err.message
          : "This image format can't be read. Try JPG or PNG.",
      );
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const openPicker = () => {
    if (busy) return;
    if (!consent) {
      nudgeConsent();
      showToast("Tick the consent box first. The photo slot unlocks right after.");
      return;
    }
    // Guard against label/input double-open loops on some mobile browsers
    if (openingPicker.current) return;
    openingPicker.current = true;
    fileInputRef.current?.click();
    window.setTimeout(() => {
      openingPicker.current = false;
    }, 800);
  };

  const snip = async () => {
    if (!consent) {
      nudgeConsent();
      showToast("Please accept upload consent first.");
      return;
    }
    if (!file) {
      showToast("Place a photo first.");
      return;
    }

    setBusy(true);
    setStepIndex(0);
    setProgressPercent(2);
    setProgressLabel("Starting on-device cut…");
    if (isMobileViewport()) {
      document
        .getElementById("stage")
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    }

    try {
      const { blob, width, height } = await removeBackgroundLocal(file, {
        onProgress: ({ key, current, total, percent }) => {
          setStepIndex(mapProgressToStep(key, current, total));
          setProgressPercent(percent);
          setProgressLabel(progressCopy(key, percent));
        },
      });

      if (resultUrl) URL.revokeObjectURL(resultUrl);
      const url = URL.createObjectURL(blob);
      setResultBlob(blob);
      setResultUrl(url);
      setMeta({ w: width, h: height });
      setStepIndex(4);
      setProgressPercent(100);
      setProgressLabel("Cut complete.");
      showToast(`Clean PNG cutout · ${width}×${height}. Ready to download.`);
    } catch (err) {
      console.error(err);
      showToast(
        err instanceof Error
          ? err.message
          : "Could not remove background. Try a smaller JPG or PNG.",
      );
    } finally {
      setBusy(false);
    }
  };

  const download = () => {
    if (!resultBlob) return;
    const a = document.createElement("a");
    a.href = resultUrl || URL.createObjectURL(resultBlob);
    const base = (file?.name || "snipmat").replace(/\.[^.]+$/, "");
    const size = meta ? `-${meta.w}x${meta.h}` : "";
    a.download = `${base}${size}-cutout.png`;
    a.click();
  };

  const locked = !consent;
  const canSnip = consent && !!file && !busy;
  const maxMb = Math.round(PROCESS_LIMITS.maxBytes / (1024 * 1024));
  const flowStep = !consent ? 0 : !file ? 1 : !resultBlob ? 2 : 3;
  const washiText = locked
    ? "tick the box first ↑"
    : previewUrl
      ? "tap to swap"
      : "drop or tap";

  return (
    <>
      <div className="mat" aria-hidden />
      <ScanField />

      <div className="app">
        <header className="top">
          <h1 className="badge">
            Snipmat
            <span className="sr-only"> — private, on-device background removal</span>
          </h1>
          <div className="top-note">cut on your table · nothing mailed</div>
          <div className="privacy-pill">
            <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden>
              <path
                d="M4.5 7V5a3.5 3.5 0 0 1 7 0v2M3.5 7h9v7h-9z"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
              />
            </svg>
            Runs 100% in your browser
          </div>
        </header>

        <main className="main">
          <ProcessStage
            stepIndex={stepIndex}
            previewUrl={previewUrl}
            resultUrl={resultUrl}
            busy={busy}
            progressPercent={progressPercent}
            progressLabel={progressLabel}
            onStepChange={setStepIndex}
          />

          <section className="panel panel-upload" aria-labelledby="upload-title">
            <div className="panel-head">
              <h2 id="upload-title">Your photo</h2>
              <span className="chip">Never uploaded</span>
            </div>

            <ol className="flow" aria-label="Progress">
              {FLOW.map((label, i) => (
                <li
                  key={label}
                  className={i < flowStep ? "done" : i === flowStep ? "now" : undefined}
                  aria-current={i === flowStep ? "step" : undefined}
                >
                  <span className="flow-num" aria-hidden>
                    {i < flowStep ? "✓" : i + 1}
                  </span>
                  {label}
                </li>
              ))}
            </ol>

            <label
              className={`consent${consent ? " is-on" : ""}${nudge ? " nudge" : ""}`}
              onAnimationEnd={() => setNudge(false)}
            >
              <input
                ref={consentRef}
                type="checkbox"
                checked={consent}
                disabled={busy}
                onChange={(e) => {
                  setConsent(e.target.checked);
                  showToast(
                    e.target.checked
                      ? "Unlocked. Drop or tap to place a photo."
                      : "Upload locked until you consent.",
                  );
                }}
              />
              <span>
                Process my image <strong>on this device only</strong>. I agree to
                the{" "}
                <Link href="/privacy" target="_blank">
                  Privacy Policy
                </Link>{" "}
                and{" "}
                <Link href="/terms" target="_blank">
                  Terms
                </Link>
                .
              </span>
            </label>

            <div className="print-wrap">
              <div className={`washi a${locked ? " is-locked" : ""}`} aria-hidden>
                {washiText}
              </div>

              <div
                className={`print${locked ? " is-locked" : ""}${dragOver ? " is-over" : ""}`}
                role="button"
                tabIndex={busy ? -1 : 0}
                aria-disabled={locked || busy}
                aria-label={
                  locked
                    ? "Place photo (locked until you tick the consent box)"
                    : previewUrl
                      ? "Replace photo"
                      : "Place photo"
                }
                onClick={() => openPicker()}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    openPicker();
                  }
                }}
              >
                <div
                  className={`well${previewUrl ? " has-file" : ""}${dragOver ? " dragover" : ""}`}
                  onDragEnter={(e) => {
                    e.preventDefault();
                    setDragOver(true);
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOver(true);
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    setDragOver(false);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOver(false);
                    void acceptFile(e.dataTransfer.files?.[0]);
                  }}
                >
                  <div className="idle">
                    <span className="idle-icon" aria-hidden>
                      {locked ? (
                        <svg viewBox="0 0 24 24" width="28" height="28">
                          <path
                            d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5z"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                          />
                        </svg>
                      ) : (
                        <svg viewBox="0 0 24 24" width="28" height="28">
                          <path
                            d="M12 16V4m0 0-5 5m5-5 5 5M4 15v5h16v-5"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      )}
                    </span>
                    <h3>{locked ? "Locked" : dragOver ? "Let go" : "Place photo"}</h3>
                    <p>
                      {locked
                        ? "Tick the consent box above to unlock."
                        : "Drop it here or tap to browse."}
                    </p>
                    <p className="idle-spec">
                      PNG · JPG · WEBP · up to {maxMb} MB, {PROCESS_LIMITS.maxEdge}px
                    </p>
                  </div>
                  {previewUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={previewUrl} alt="Selected photo" />
                  ) : null}
                </div>
                <div className="meta">
                  <b title={file?.name}>{file ? file.name : "untitled print"}</b>
                  <span>
                    {file && meta
                      ? `${meta.w}×${meta.h} · ${(file.size / 1024).toFixed(0)} kb`
                      : "awaiting paper"}
                  </span>
                </div>
              </div>
              <input
                id="fileInput"
                ref={fileInputRef}
                className="file-input"
                type="file"
                tabIndex={-1}
                accept="image/png,image/jpeg,image/jpg,image/webp,.png,.jpg,.jpeg,.webp"
                disabled={locked || busy}
                onChange={(e) => {
                  const picked = e.target.files?.[0];
                  void acceptFile(picked);
                }}
              />
            </div>

            <div className="upload-actions">
              <button
                className="btn btn-ghost"
                type="button"
                onClick={clearAll}
                disabled={busy || (!file && !consent)}
              >
                Clear
              </button>
              {resultBlob ? (
                <button className="btn btn-cut" type="button" onClick={download}>
                  <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden>
                    <path
                      d="M8 2v8m0 0-3.5-3.5M8 10l3.5-3.5M2.5 13.5h11"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </svg>
                  Download PNG
                  {meta ? <small>{meta.w}×{meta.h}</small> : null}
                </button>
              ) : (
                <button
                  className="btn btn-cut"
                  type="button"
                  disabled={!canSnip}
                  onClick={() => void snip()}
                >
                  {busy ? (
                    <span className="btn-busy">
                      <span className="btn-spinner" aria-hidden />
                      Snipping {Math.round(progressPercent)}%
                    </span>
                  ) : (
                    <>
                      <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden>
                        <circle cx="4" cy="12.5" r="2" fill="none" stroke="currentColor" strokeWidth="1.6" />
                        <circle cx="12" cy="12.5" r="2" fill="none" stroke="currentColor" strokeWidth="1.6" />
                        <path d="M5.3 11 12 2M10.7 11 4 2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                      </svg>
                      Snip background
                    </>
                  )}
                </button>
              )}
            </div>
          </section>
        </main>

        <footer className="foot">
          <div>
            © {year} Snipmat · Free &amp; open source (
            <a href="https://www.gnu.org/licenses/agpl-3.0.html" target="_blank" rel="noreferrer">
              AGPL-3.0
            </a>
            ). Your photos never leave this device.
          </div>
          <nav aria-label="Legal">
            <a href="https://github.com/nuthanm/snipmat" target="_blank" rel="noreferrer">
              Source code
            </a>
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
            <Link href="/consent">Upload consent</Link>
          </nav>
        </footer>
      </div>

      <div
        className={`toast${toast ? " show" : ""}`}
        role="status"
        aria-live="polite"
      >
        {toast}
      </div>
    </>
  );
}
