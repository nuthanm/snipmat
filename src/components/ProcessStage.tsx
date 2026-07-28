"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";

export const DEMO_STEPS = [
  { title: "Photo lands", sub: "Image arrives on the table — still local." },
  { title: "Model scans", sub: "AI looks at every pixel to find the subject." },
  { title: "Mask forms", sub: "A map is drawn: keep vs remove." },
  { title: "Background peels", sub: "Mask applied — background drops away." },
  { title: "Subject remains", sub: "Transparent result. Nothing left this device." },
] as const;

type Props = {
  stepIndex: number;
  previewUrl?: string | null;
  resultUrl?: string | null;
  busy?: boolean;
  progressPercent?: number;
  progressLabel?: string;
  onStepChange?: (index: number) => void;
};

export function ProcessStage({
  stepIndex,
  previewUrl,
  resultUrl,
  busy,
  progressPercent = 0,
  progressLabel,
  onStepChange,
}: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const snipTlRef = useRef<gsap.core.Timeline | null>(null);
  const onStepChangeRef = useRef(onStepChange);
  onStepChangeRef.current = onStepChange;

  // Idle looping demo (no user photo / not busy)
  useEffect(() => {
    if (busy || resultUrl || previewUrl) {
      tlRef.current?.kill();
      return;
    }

    const root = rootRef.current;
    if (!root) return;

    const card = root.querySelector<HTMLElement>("#card");
    const scan = root.querySelector<HTMLElement>("#layerScan");
    const mask = root.querySelector<HTMLElement>("#layerMask");
    const peel = root.querySelector<HTMLElement>("#layerPeel");
    const bg = root.querySelector<HTMLElement>("#layerBg");
    const subject = root.querySelector<HTMLElement>("#layerSubject");
    const checker = root.querySelector<HTMLElement>("#checker");
    const badge = root.querySelector<HTMLElement>("#localBadge");
    if (!card || !scan || !mask || !peel || !bg || !subject || !checker || !badge)
      return;

    const setStep = (i: number) => onStepChangeRef.current?.(i);

    gsap.set([scan, mask, peel, bg, subject, checker, badge, card], {
      clearProps: "all",
    });
    gsap.set(subject, { opacity: 1 });
    gsap.set(bg, { opacity: 1 });
    gsap.set(peel, { opacity: 1, x: 0, rotation: 0 });
    gsap.set(scan, { opacity: 0, top: "-8%" });
    gsap.set(mask, { opacity: 0, clipPath: "inset(0 100% 0 0)" });
    gsap.set(checker, { opacity: 0 });
    gsap.set(badge, { opacity: 0, y: 8 });
    gsap.set(card, { y: 20, opacity: 0.55, scale: 0.93 });

    const tl = gsap.timeline({
      defaults: { ease: "power2.inOut" },
      repeat: -1,
      repeatDelay: 1.1,
    });

    tl.add(() => setStep(0))
      .to(card, { y: 0, opacity: 1, scale: 1, duration: 0.65 })
      .add(() => setStep(1))
      .to(scan, { opacity: 1, duration: 0.12 })
      .to(scan, { top: "96%", duration: 1.0 })
      .to(scan, { opacity: 0, duration: 0.15 })
      .add(() => setStep(2))
      .to(mask, {
        opacity: 0.85,
        clipPath: "inset(0 0% 0 0)",
        duration: 0.85,
      })
      .to(mask, { opacity: 0, duration: 0.25 })
      .add(() => setStep(3))
      .to(peel, { x: "72%", rotation: 11, opacity: 0, duration: 0.95 }, "<")
      .to(bg, { opacity: 0, duration: 0.7 }, "<0.1")
      .to(checker, { opacity: 1, duration: 0.4 }, "<0.2")
      .add(() => setStep(4))
      .to(badge, { opacity: 1, y: 0, duration: 0.4 })
      .to({}, { duration: 0.85 });

    tlRef.current = tl;
    return () => {
      tl.kill();
    };
  }, [busy, resultUrl, previewUrl]);

  // Live snip story over the user's photo
  useEffect(() => {
    if (!busy || !previewUrl) {
      snipTlRef.current?.kill();
      return;
    }

    const root = rootRef.current;
    if (!root) return;

    tlRef.current?.kill();

    const card = root.querySelector<HTMLElement>("#card");
    const scan = root.querySelector<HTMLElement>("#layerScan");
    const mask = root.querySelector<HTMLElement>("#layerMask");
    const peel = root.querySelector<HTMLElement>("#layerPeel");
    const bg = root.querySelector<HTMLElement>("#layerBg");
    const subject = root.querySelector<HTMLElement>("#layerSubject");
    const checker = root.querySelector<HTMLElement>("#checker");
    const badge = root.querySelector<HTMLElement>("#localBadge");
    const livePhoto = root.querySelector<HTMLElement>("#livePhoto");
    if (!card || !scan || !mask || !peel || !bg || !subject || !checker || !badge)
      return;

    gsap.set(subject, { opacity: 0 });
    gsap.set(bg, { opacity: 0 });
    gsap.set(livePhoto, { opacity: 1 });
    gsap.set(peel, {
      opacity: 1,
      x: 0,
      rotation: 0,
      backgroundImage: previewUrl ? `url(${previewUrl})` : "none",
      backgroundSize: "cover",
      backgroundPosition: "center",
    });
    gsap.set(scan, { opacity: 0, top: "-8%" });
    gsap.set(mask, { opacity: 0, clipPath: "inset(0 100% 0 0)" });
    gsap.set(checker, { opacity: 0 });
    gsap.set(badge, { opacity: 0, y: 8 });
    gsap.set(card, { y: 0, opacity: 1, scale: 1 });

    const tl = gsap.timeline({ defaults: { ease: "power2.inOut" }, repeat: -1 });
    tl.to(scan, { opacity: 1, duration: 0.1 })
      .to(scan, { top: "96%", duration: 1.15 })
      .to(scan, { opacity: 0, duration: 0.12 })
      .to(mask, { opacity: 0.55, clipPath: "inset(0 0% 0 0)", duration: 0.7 })
      .to(mask, { opacity: 0, duration: 0.2 })
      .to(peel, { x: "78%", rotation: 10, opacity: 0, duration: 0.9 })
      .to(checker, { opacity: 1, duration: 0.35 }, "<0.15")
      .to(badge, { opacity: 1, y: 0, duration: 0.3 })
      .to({}, { duration: 0.55 })
      .set(peel, { x: 0, rotation: 0, opacity: 1 })
      .set(checker, { opacity: 0.15 })
      .set(badge, { opacity: 0, y: 8 })
      .set(scan, { top: "-8%" });

    snipTlRef.current = tl;
    return () => {
      tl.kill();
      gsap.set(peel, { clearProps: "backgroundImage,backgroundSize,backgroundPosition" });
    };
  }, [busy, previewUrl]);

  useEffect(() => {
    if (!resultUrl) return;
    const root = rootRef.current;
    if (!root) return;
    snipTlRef.current?.kill();
    const badge = root.querySelector<HTMLElement>("#localBadge");
    const checker = root.querySelector<HTMLElement>("#checker");
    const peel = root.querySelector<HTMLElement>("#layerPeel");
    gsap.to(badge, { opacity: 1, y: 0, duration: 0.35 });
    gsap.to(checker, { opacity: 1, duration: 0.3 });
    gsap.set(peel, { opacity: 0, clearProps: "backgroundImage" });
  }, [resultUrl]);

  const step = DEMO_STEPS[stepIndex] ?? DEMO_STEPS[0];
  const showLive = Boolean(previewUrl) && (busy || !resultUrl);
  const showResult = Boolean(resultUrl);

  return (
    <section className="panel" aria-label="How the cut works">
      <div className="panel-head">
        <h1>How the cut works</h1>
        <span className="chip">{busy ? "Cutting" : showResult ? "Done" : "On device"}</span>
      </div>

      <div className="stage" id="stage" ref={rootRef}>
        <div
          className={`card${showResult ? " has-result" : ""}${busy ? " is-busy" : ""}${showLive ? " has-live" : ""}`}
          id="card"
        >
          <div className="checker" id="checker" />
          {previewUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              id="livePhoto"
              className={`user-photo${showLive && !showResult ? " on" : ""}`}
              src={previewUrl}
              alt=""
            />
          ) : null}
          {resultUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="user-photo on result-photo" src={resultUrl} alt="Cutout result" />
          ) : null}
          <div className="layer-bg" id="layerBg" />
          <div className="layer-peel" id="layerPeel" />
          <div className="layer-mask" id="layerMask" />
          <div className="layer-subject" id="layerSubject" />
          <div className="layer-scan" id="layerScan" />
        </div>

        {busy ? (
          <div className="progress-overlay" role="status" aria-live="polite">
            <div className="progress-ring" aria-hidden>
              <svg viewBox="0 0 48 48">
                <circle className="track" cx="24" cy="24" r="18" />
                <circle
                  className="value"
                  cx="24"
                  cy="24"
                  r="18"
                  style={{
                    strokeDasharray: `${Math.max(2, (progressPercent / 100) * 113)} 113`,
                  }}
                />
              </svg>
              <span>{Math.round(progressPercent)}%</span>
            </div>
            <p>{progressLabel || "Snipping on this device…"}</p>
          </div>
        ) : null}

        <div className="local-badge" id="localBadge">
          Stays on this device
        </div>
      </div>

      <div className="caption">
        <div className="dots" aria-hidden>
          {DEMO_STEPS.map((_, i) => (
            <i key={i} className={i === stepIndex ? "on" : undefined} />
          ))}
        </div>
        <div className="step-title">{step.title}</div>
        <div className="step-sub">{step.sub}</div>
      </div>
    </section>
  );
}
