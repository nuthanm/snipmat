import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Terms of Use — KeepCut" };

export default function TermsPage() {
  return (
    <div className="legal-page">
      <article className="legal-sheet">
        <div className="badge">KeepCut</div>
        <h1>Terms of Use</h1>
        <p className="meta">Last updated: July 28, 2026</p>

        <h2>Service</h2>
        <p>
          KeepCut provides private, on-device background removal. Results are
          provided “as is.” Quality depends on your device and image.
        </p>

        <h2>Your content</h2>
        <ul>
          <li>You must only upload images you have the right to use.</li>
          <li>You are responsible for how you use cutout results.</li>
          <li>Do not upload unlawful, harmful, or infringing content.</li>
        </ul>

        <h2>Acceptable use</h2>
        <p>
          Do not abuse, overload, or reverse-engineer the service in ways that
          harm other users or the host.
        </p>

        <h2>Disclaimer</h2>
        <p>
          To the fullest extent allowed by law, KeepCut is provided without
          warranties of merchantability or fitness for a particular purpose.
        </p>

        <Link className="legal-back" href="/">
          ← Back to KeepCut
        </Link>
        {" · "}
        <Link className="legal-back" href="/privacy">
          Privacy
        </Link>
        {" · "}
        <Link className="legal-back" href="/consent">
          Upload consent
        </Link>
      </article>
    </div>
  );
}
