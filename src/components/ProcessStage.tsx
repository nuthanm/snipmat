"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import gsap from "gsap";
import { SAMPLE_SCENES } from "./sampleScenes";

export const DEMO_STEPS = [
  { title: "Photo lands", sub: "Image arrives on the table — still local." },
  { title: "Model scans", sub: "AI looks at every pixel to find the subject." },
  { title: "Mask forms", sub: "A map is drawn: keep vs remove." },
  { title: "Background peels", sub: "Mask applied — background drops away." },
  { title: "Subject remains", sub: "Transparent result. Nothing left this device." },
] as const;

const BACKDROPS = [
  { id: "checker", label: "Transparent" },
  { id: "white", label: "White" },
  { id: "ink", label: "Black" },
  { id: "mat", label: "Green" },
] as const;

type Backdrop = (typeof BACKDROPS)[number]["id"];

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
  const [split, setSplit] = useState(50);
  const [backdrop, setBackdrop] = useState<Backdrop>("checker");
  const [sceneIndex, setSceneIndex] = useState(0);
  const scene = SAMPLE_SCENES[sceneIndex];

  // Random first scene after mount (keeps server/client markup identical)
  useEffect(() => {
    setSceneIndex(Math.floor(Math.random() * SAMPLE_SCENES.length));
  }, []);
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
      repeatDelay: 0.6,
      // New random sample every loop — never the same one twice in a row
      onRepeat: () =>
        setSceneIndex((cur) => {
          const next = Math.floor(Math.random() * (SAMPLE_SCENES.length - 1));
          return next >= cur ? next + 1 : next;
        }),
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
      .to({}, { duration: 1.5 });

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
    if (badge) gsap.to(badge, { opacity: 1, y: 0, duration: 0.35 });
    if (checker) gsap.to(checker, { opacity: 1, duration: 0.3 });
    if (peel) gsap.set(peel, { opacity: 0, clearProps: "backgroundImage" });

    // Wipe from original to cutout, then rest at the midpoint
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setSplit(50);
      return;
    }
    const state = { v: 100 };
    const tween = gsap.to(state, {
      v: 50,
      duration: 1.1,
      ease: "power3.inOut",
      delay: 0.15,
      onUpdate: () => setSplit(Math.round(state.v)),
    });
    return () => {
      tween.kill();
    };
  }, [resultUrl]);

  const step = DEMO_STEPS[stepIndex] ?? DEMO_STEPS[0];
  const showLive = Boolean(previewUrl) && (busy || !resultUrl);
  const showResult = Boolean(resultUrl);

  return (
    <section className="panel panel-stage" aria-labelledby="stage-title">
      <div className="panel-head">
        <h2 id="stage-title">{showResult ? "Your cutout" : "How the cut works"}</h2>
        <span className={`chip${busy ? " chip-live" : ""}`}>
          {busy ? "Cutting" : showResult ? "Done" : "On device"}
        </span>
      </div>

      <div
        className={`stage${showResult ? " has-result" : ""}`}
        id="stage"
        ref={rootRef}
      >
        <div
          className={`card${busy ? " is-busy" : ""}${showLive ? " has-live" : ""}`}
          id="card"
          aria-hidden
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
          <div className="layer-bg" id="layerBg">
            {scene.bg(`${scene.id}-a`)}
          </div>
          <div className="layer-peel" id="layerPeel">
            {scene.bg(`${scene.id}-b`)}
          </div>
          <div className="layer-mask" id="layerMask">
            {scene.subject(`${scene.id}-c`)}
          </div>
          <div className="layer-subject" id="layerSubject">
            {scene.subject(`${scene.id}-d`)}
          </div>
          <div className="layer-scan" id="layerScan" />
        </div>

        {showResult && resultUrl && previewUrl ? (
          <div
            className={`compare bd-${backdrop}`}
            style={{ "--split": `${split}%` } as CSSProperties}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="compare-after" src={resultUrl} alt="Cutout result" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="compare-before" src={previewUrl} alt="" aria-hidden />
            <div className="compare-handle" aria-hidden>
              <span />
            </div>
            <span className="compare-tag is-left" aria-hidden>Original</span>
            <span className="compare-tag is-right" aria-hidden>Cutout</span>
            <input
              className="compare-range"
              type="range"
              min={0}
              max={100}
              value={split}
              onChange={(e) => setSplit(Number(e.target.value))}
              aria-label="Compare original and cutout"
              aria-valuetext={`${split}% original`}
            />
          </div>
        ) : null}

        {busy ? (
          <div
            className="progress-overlay"
            role="progressbar"
            aria-label="Background removal progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progressPercent)}
          >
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

        {!previewUrl && !busy ? (
          <div className="sample-tag" aria-live="off">
            <span>Sample</span> {scene.label}
          </div>
        ) : null}

        <div className="local-badge" id="localBadge" aria-hidden>
          Stays on this device
        </div>
      </div>

      <div className="caption">
        {showResult ? (
          <div className="backdrops" role="radiogroup" aria-label="Preview backdrop">
            <span className="backdrops-label">Preview on</span>
            {BACKDROPS.map((b) => (
              <button
                key={b.id}
                type="button"
                role="radio"
                aria-checked={backdrop === b.id}
                className={`swatch sw-${b.id}`}
                onClick={() => setBackdrop(b.id)}
                title={b.label}
              >
                <span className="sr-only">{b.label}</span>
              </button>
            ))}
            <span className="backdrops-hint">Drag the handle to compare</span>
          </div>
        ) : (
          <>
            <ol className="dots" aria-label="Steps">
              {DEMO_STEPS.map((s, i) => (
                <li
                  key={s.title}
                  className={i === stepIndex ? "on" : i < stepIndex ? "done" : undefined}
                  aria-current={i === stepIndex ? "step" : undefined}
                >
                  <span className="sr-only">{s.title}</span>
                </li>
              ))}
            </ol>
            <div className="step-title">
              <span className="step-num">0{stepIndex + 1}</span> {step.title}
            </div>
            <div className="step-sub">{step.sub}</div>
          </>
        )}
      </div>
    </section>
  );
}
