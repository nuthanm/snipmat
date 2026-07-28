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
  resultUrl?: string | null;
  busy?: boolean;
  onStepChange?: (index: number) => void;
};

export function ProcessStage({
  stepIndex,
  resultUrl,
  busy,
  onStepChange,
}: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const onStepChangeRef = useRef(onStepChange);
  onStepChangeRef.current = onStepChange;

  useEffect(() => {
    if (busy || resultUrl) {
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
  }, [busy, resultUrl]);

  useEffect(() => {
    if (!busy && !resultUrl) return;
    const root = rootRef.current;
    if (!root) return;
    const badge = root.querySelector<HTMLElement>("#localBadge");
    const checker = root.querySelector<HTMLElement>("#checker");
    if (resultUrl) {
      gsap.to(badge, { opacity: 1, y: 0, duration: 0.35 });
      gsap.to(checker, { opacity: 1, duration: 0.3 });
    }
  }, [busy, resultUrl]);

  const step = DEMO_STEPS[stepIndex] ?? DEMO_STEPS[0];

  return (
    <section className="panel" aria-label="How the cut works">
      <div className="panel-head">
        <h1>How the cut works</h1>
        <span className="chip">{busy ? "Cutting" : "On device"}</span>
      </div>

      <div className="stage" id="stage" ref={rootRef}>
        <div className={`card${resultUrl ? " has-result" : ""}`} id="card">
          <div className="checker" id="checker" />
          {resultUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="user-photo on" src={resultUrl} alt="Cutout result" />
          ) : null}
          <div className="layer-bg" id="layerBg" />
          <div className="layer-peel" id="layerPeel" />
          <div className="layer-mask" id="layerMask" />
          <div className="layer-subject" id="layerSubject" />
          <div className="layer-scan" id="layerScan" />
        </div>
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
