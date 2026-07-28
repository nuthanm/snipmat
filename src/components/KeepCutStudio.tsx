"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ProcessStage } from "./ProcessStage";
import { ScanField } from "./ScanField";
import { removeBackgroundLocal } from "@/lib/remove-bg";

function mapProgressToStep(key: string, current: number, total: number): number {
  const ratio = total > 0 ? current / total : 0;
  const k = key.toLowerCase();
  if (k.includes("fetch") || k.includes("download") || k.includes("model")) {
    return ratio < 0.9 ? 1 : 2;
  }
  if (k.includes("compute") || k.includes("infer") || k.includes("process")) {
    return ratio < 0.5 ? 2 : 3;
  }
  if (ratio < 0.2) return 1;
  if (ratio < 0.55) return 2;
  if (ratio < 0.85) return 3;
  return 4;
}

export function KeepCutStudio() {
  const [year, setYear] = useState("2026");
  const [consent, setConsent] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const [busy, setBusy] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setYear(String(new Date().getFullYear()));
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      if (resultUrl) URL.revokeObjectURL(resultUrl);
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, [previewUrl, resultUrl]);

  const clearFile = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    if (resultUrl) URL.revokeObjectURL(resultUrl);
    setFile(null);
    setPreviewUrl(null);
    setResultUrl(null);
    setResultBlob(null);
    setBusy(false);
    setStepIndex(0);
    if (fileInputRef.current) fileInputRef.current.value = "";
    showToast("Cleared.");
  };

  const acceptFile = (next: File | undefined | null) => {
    if (!consent) {
      showToast("Accept consent below first.");
      return;
    }
    if (!next || !next.type.startsWith("image/")) {
      showToast("Please choose an image file.");
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    if (resultUrl) URL.revokeObjectURL(resultUrl);
    const url = URL.createObjectURL(next);
    setFile(next);
    setPreviewUrl(url);
    setResultUrl(null);
    setResultBlob(null);
    showToast("Photo ready. Hit snip to cut the background.");
  };

  const snip = async () => {
    if (!consent) {
      showToast("Please accept upload consent first.");
      return;
    }
    if (!file) {
      showToast("Place a photo on the print first.");
      return;
    }

    setBusy(true);
    setStepIndex(0);
    showToast("Loading model on this device… first run may take a moment.");

    try {
      const blob = await removeBackgroundLocal(file, {
        onProgress: ({ key, current, total }) => {
          setStepIndex(mapProgressToStep(key, current, total));
        },
      });

      if (resultUrl) URL.revokeObjectURL(resultUrl);
      const url = URL.createObjectURL(blob);
      setResultBlob(blob);
      setResultUrl(url);
      setStepIndex(4);
      showToast("Cut complete · PNG stays on this device.");
    } catch (err) {
      console.error(err);
      showToast(
        err instanceof Error
          ? err.message
          : "Could not remove background. Try a smaller image.",
      );
    } finally {
      setBusy(false);
    }
  };

  const download = () => {
    if (!resultBlob) return;
    const a = document.createElement("a");
    a.href = resultUrl || URL.createObjectURL(resultBlob);
    a.download = `${(file?.name || "keepcut").replace(/\.[^.]+$/, "")}-cut.png`;
    a.click();
  };

  const locked = !consent;
  const canSnip = consent && !!file && !busy;

  return (
    <>
      <div className="mat" aria-hidden />
      <ScanField />

      <div className="app">
        <header className="top">
          <div className="badge">KeepCut</div>
          <div className="top-note">cut on your table · nothing mailed</div>
        </header>

        <main className="main">
          <ProcessStage
            stepIndex={stepIndex}
            resultUrl={resultUrl}
            busy={busy}
            onStepChange={setStepIndex}
          />

          <section className="panel" aria-label="Upload photo">
            <div className="panel-head">
              <h2>Your photo</h2>
              <span className="chip">Local</span>
            </div>

            <p className="upload-lede">
              Watch the process on the left.{" "}
              <strong>Drop a photo here</strong> when you’re ready — it stays in
              this browser.
            </p>

            <div className="print-wrap">
              <div className="washi a">drop here →</div>
              <div className="washi b">then snip</div>

              <label
                className={`print${locked ? " is-locked" : ""}`}
                htmlFor="fileInput"
                onClick={(e) => {
                  if (locked) {
                    e.preventDefault();
                    showToast("Accept consent below first.");
                  }
                }}
              >
                <div
                  className={`well${previewUrl ? " has-file" : ""}${dragOver ? " dragover" : ""}`}
                  onDragEnter={(e) => {
                    e.preventDefault();
                    if (consent) setDragOver(true);
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (consent) setDragOver(true);
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    setDragOver(false);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOver(false);
                    acceptFile(e.dataTransfer.files?.[0]);
                  }}
                >
                  <div className="idle">
                    <h3>Place photo</h3>
                    <p>PNG, JPG, or WEBP. Accept consent below first.</p>
                  </div>
                  {previewUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={previewUrl} alt="Selected preview" />
                  ) : null}
                </div>
                <div className="meta">
                  <span>
                    <b>{file ? file.name.slice(0, 22) : "untitled print"}</b>
                  </span>
                  <span>
                    {file
                      ? `${(file.size / 1024).toFixed(0)} kb · local`
                      : "awaiting paper"}
                  </span>
                </div>
              </label>
              <input
                id="fileInput"
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                disabled={locked || busy}
                onChange={(e) => acceptFile(e.target.files?.[0])}
              />
            </div>

            <label className="consent">
              <input
                type="checkbox"
                checked={consent}
                disabled={busy}
                onChange={(e) => {
                  setConsent(e.target.checked);
                  showToast(
                    e.target.checked
                      ? "Consent saved. You can place a photo."
                      : "Upload locked until you consent.",
                  );
                }}
              />
              <span>
                I consent to process this image{" "}
                <strong>on my device only</strong> for background removal. I
                agree to the{" "}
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

            <div className="upload-actions">
              <button
                className="btn btn-ghost"
                type="button"
                onClick={clearFile}
                disabled={busy}
              >
                Clear
              </button>
              {resultBlob ? (
                <button className="btn btn-cut" type="button" onClick={download}>
                  Download PNG
                </button>
              ) : (
                <button
                  className="btn btn-cut"
                  type="button"
                  disabled={!canSnip}
                  onClick={snip}
                >
                  {busy ? "Snipping…" : "Snip background"}
                </button>
              )}
            </div>
          </section>
        </main>

        <footer className="foot">
          <div>© {year} KeepCut. All rights reserved.</div>
          <nav aria-label="Legal">
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
            <Link href="/consent">Upload consent</Link>
          </nav>
        </footer>
      </div>

      <div className={`toast${toast ? " show" : ""}`} role="status">
        {toast}
      </div>
    </>
  );
}
