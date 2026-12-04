import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy Policy — Snipmat" };

export default function PrivacyPage() {
  return (
    <div className="legal-page">
      <article className="legal-sheet">
        <div className="badge">Snipmat</div>
        <h1>Privacy Policy</h1>
        <p className="meta">Last updated: July 28, 2026</p>

        <h2>What we process</h2>
        <p>
          Snipmat removes image backgrounds <strong>on your device</strong> (in
          your browser). Uploaded images are used only in your local session and
          are <strong>not uploaded to Snipmat servers</strong>.
        </p>

        <h2>What we do not do</h2>
        <ul>
          <li>We do not store your photos on our servers.</li>
          <li>We do not sell your images.</li>
          <li>We do not use your images to train models.</li>
        </ul>

        <h2>Models &amp; technical data</h2>
        <p>
          The first run may download an AI model and WebAssembly files into your
          browser cache so processing can run locally. Basic site hosting logs
          (e.g. IP, browser type) may be collected by the host when you load the
          page.
        </p>

        <h2>Cookies</h2>
        <p>
          Snipmat does not set advertising cookies. Consent choices live only in
          your current session unless you clear site data.
        </p>

        <Link className="legal-back" href="/">
          ← Back to Snipmat
        </Link>
        {" · "}
        <Link className="legal-back" href="/terms">
          Terms
        </Link>
        {" · "}
        <Link className="legal-back" href="/consent">
          Upload consent
        </Link>
      </article>
    </div>
  );
}
