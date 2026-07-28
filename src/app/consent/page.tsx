import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Upload Consent — KeepCut" };

export default function ConsentPage() {
  return (
    <div className="legal-page">
      <article className="legal-sheet">
        <div className="badge">KeepCut</div>
        <h1>Upload consent</h1>
        <p className="meta">Required before placing a photo</p>

        <div className="callout">
          By ticking the consent box in the app, you agree that KeepCut may
          process your selected image <strong>on your device</strong> for
          background removal. The image is not sent to KeepCut servers.
        </div>

        <h2>You confirm that</h2>
        <ul>
          <li>You own the image or have permission to process it.</li>
          <li>Processing happens locally in your browser.</li>
          <li>
            You can clear the image at any time with <strong>Clear</strong>.
          </li>
          <li>
            You have read our{" "}
            <Link href="/privacy">Privacy Policy</Link> and{" "}
            <Link href="/terms">Terms</Link>.
          </li>
        </ul>

        <h2>Withdrawing consent</h2>
        <p>
          Uncheck the consent box or clear the photo. Reloading the page also
          clears the local session image.
        </p>

        <Link className="legal-back" href="/">
          ← Back to KeepCut
        </Link>
      </article>
    </div>
  );
}
