import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // onnxruntime / imgly fetch models + wasm in the browser
  serverExternalPackages: ["@imgly/background-removal", "onnxruntime-web"],
  // Intentionally no COOP/COEP: credentialless isolation breaks or is flaky on
  // mobile Safari/Chrome and can contribute to tab reloads with WASM threads.
  // @imgly falls back to single-threaded inference without SharedArrayBuffer.
};

export default nextConfig;
