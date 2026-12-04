import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Terms of Use — Snipmat" };

export default function TermsPage() {
  return (
    <div className="legal-page">
      <article className="legal-sheet">
        <div className="badge">Snipmat</div>
        <h1>Terms of Use</h1>
        <p className="meta">Last updated: December 4, 2026</p>

        <h2>Service</h2>
        <p>
          Snipmat provides private, on-device background removal. Results are
          provided “as is.” Quality depends on your device and image.
        </p>

        <h2>Your content</h2>
        <ul>
          <li>You must only upload images you have the right to use.</li>
          <li>You are responsible for how you use cutout results.</li>
          <li>Do not upload unlawful, harmful, or infringing content.</li>
        </ul>

        <h2>Free &amp; open source</h2>
        <p>
          Snipmat is free to use, and its source code is public under the{" "}
          <a href="https://www.gnu.org/licenses/agpl-3.0.html" target="_blank" rel="noreferrer">
            GNU AGPL-3.0
          </a>
          . You may read, fork, modify and self-host it. If you run a modified
          version for others, the license asks you to share your changes under
          the same terms. Source:{" "}
          <a href="https://github.com/nuthanm/snipmat" target="_blank" rel="noreferrer">
            github.com/nuthanm/snipmat
          </a>
          .
        </p>

        <h2>Acceptable use</h2>
        <p>
          Do not abuse or overload the hosted service in ways that harm other
          users or the host.
        </p>

        <h2>Disclaimer</h2>
        <p>
          To the fullest extent allowed by law, Snipmat is provided without
          warranties of merchantability or fitness for a particular purpose.
        </p>

        <Link className="legal-back" href="/">
          ← Back to Snipmat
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
