export const PROCESS_LIMITS = {
  /** Max upload size */
  maxBytes: 12 * 1024 * 1024,
  /** Stricter cap on phones to avoid tab OOM / silent reload */
  maxBytesMobile: 8 * 1024 * 1024,
  /** Longest edge in pixels (keeps aspect; never upscales) */
  maxEdge: 4096,
  /** Process/downsample target on mobile before inference */
  maxEdgeMobile: 2048,
  /** Reject tiny / invalid images */
  minEdge: 64,
  acceptMime: ["image/png", "image/jpeg", "image/webp"] as const,
};

const HEIC_MIME = /image\/hei[cf]/i;
const HEIC_EXT = /\.(hei[cf]|heifs)$/i;

export type RemoveProgress = {
  key: string;
  current: number;
  total: number;
  /** 0–100 overall estimate */
  percent: number;
};

export type RemoveOptions = {
  onProgress?: (progress: RemoveProgress) => void;
};

export type ValidateOk = {
  ok: true;
  width: number;
  height: number;
  bytes: number;
};

export type ValidateErr = {
  ok: false;
  message: string;
};

function isMobileClient(): boolean {
  if (typeof navigator === "undefined") return false;
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
}

function maxBytesForDevice(): number {
  return isMobileClient()
    ? PROCESS_LIMITS.maxBytesMobile
    : PROCESS_LIMITS.maxBytes;
}

function maxEdgeForDevice(): number {
  return isMobileClient()
    ? PROCESS_LIMITS.maxEdgeMobile
    : PROCESS_LIMITS.maxEdge;
}

function looksLikeHeic(file: File): boolean {
  if (HEIC_MIME.test(file.type)) return true;
  if (HEIC_EXT.test(file.name)) return true;
  return false;
}

/** Sniff common image magic bytes when mobile leaves File.type empty. */
async function sniffImageMime(
  file: Blob,
): Promise<"image/png" | "image/jpeg" | "image/webp" | "image/heic" | null> {
  const buf = await file.slice(0, 16).arrayBuffer();
  const u = new Uint8Array(buf);
  if (u.length >= 3 && u[0] === 0xff && u[1] === 0xd8 && u[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    u.length >= 8 &&
    u[0] === 0x89 &&
    u[1] === 0x50 &&
    u[2] === 0x4e &&
    u[3] === 0x47
  ) {
    return "image/png";
  }
  if (
    u.length >= 12 &&
    u[0] === 0x52 &&
    u[1] === 0x49 &&
    u[2] === 0x46 &&
    u[3] === 0x46 &&
    u[8] === 0x57 &&
    u[9] === 0x45 &&
    u[10] === 0x42 &&
    u[11] === 0x50
  ) {
    return "image/webp";
  }
  // ftyp....heic / heif / mif1
  if (u.length >= 12) {
    const brand = String.fromCharCode(u[8], u[9], u[10], u[11]).toLowerCase();
    if (
      brand === "heic" ||
      brand === "heif" ||
      brand === "mif1" ||
      brand === "msf1"
    ) {
      return "image/heic";
    }
  }
  return null;
}

function loadImageFromBlob(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read image."));
    };
    img.src = url;
  });
}

async function decodeToBitmap(
  blob: Blob,
): Promise<{ bitmap: ImageBitmap; width: number; height: number } | null> {
  if (typeof createImageBitmap !== "function") return null;
  try {
    const bitmap = await createImageBitmap(blob);
    return { bitmap, width: bitmap.width, height: bitmap.height };
  } catch {
    return null;
  }
}

/**
 * Re-encode any decodable image to a clean PNG Blob with a correct MIME type.
 * Fixes empty File.type on mobile and formats imgly's createImageBitmap rejects.
 */
export async function normalizeImageForProcessing(
  file: File | Blob,
  opts?: { maxEdge?: number },
): Promise<{ blob: Blob; width: number; height: number }> {
  const maxEdge = opts?.maxEdge ?? maxEdgeForDevice();

  let source: Blob = file;
  if (!source.type || source.type === "application/octet-stream") {
    const sniffed = await sniffImageMime(source);
    if (sniffed === "image/heic") {
      throw new Error(
        "This image format can't be read (HEIC). Export as JPG or PNG and try again.",
      );
    }
    if (sniffed) {
      source = new Blob([await source.arrayBuffer()], { type: sniffed });
    }
  }

  if (HEIC_MIME.test(source.type)) {
    throw new Error(
      "This image format can't be read (HEIC). Export as JPG or PNG and try again.",
    );
  }

  let width = 0;
  let height = 0;
  let draw: CanvasImageSource | null = null;
  let bitmap: ImageBitmap | null = null;

  const decoded = await decodeToBitmap(source);
  if (decoded) {
    bitmap = decoded.bitmap;
    draw = decoded.bitmap;
    width = decoded.width;
    height = decoded.height;
  } else {
    const img = await loadImageFromBlob(source);
    draw = img;
    width = img.naturalWidth;
    height = img.naturalHeight;
  }

  if (width < PROCESS_LIMITS.minEdge || height < PROCESS_LIMITS.minEdge) {
    bitmap?.close();
    throw new Error(`Image is too small (min ${PROCESS_LIMITS.minEdge}px).`);
  }

  const longEdge = Math.max(width, height);
  const scale = longEdge > maxEdge ? maxEdge / longEdge : 1;
  const outW = Math.max(1, Math.round(width * scale));
  const outH = Math.max(1, Math.round(height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) {
    bitmap?.close();
    throw new Error("Could not prepare image for cutting.");
  }
  ctx.drawImage(draw, 0, 0, outW, outH);
  bitmap?.close();

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (out) =>
        out
          ? resolve(out)
          : reject(new Error("Could not re-encode image as PNG.")),
      "image/png",
    );
  });

  return { blob, width: outW, height: outH };
}

export async function validateImageFile(
  file: File,
): Promise<ValidateOk | ValidateErr> {
  if (looksLikeHeic(file)) {
    return {
      ok: false,
      message:
        "This image format can't be read (HEIC). Export as JPG or PNG and try again.",
    };
  }

  const sniffed =
    !file.type || file.type === "application/octet-stream"
      ? await sniffImageMime(file)
      : null;

  if (sniffed === "image/heic") {
    return {
      ok: false,
      message:
        "This image format can't be read (HEIC). Export as JPG or PNG and try again.",
    };
  }

  const effectiveType = file.type || sniffed || "";
  const typeOk =
    PROCESS_LIMITS.acceptMime.includes(
      effectiveType as (typeof PROCESS_LIMITS.acceptMime)[number],
    ) ||
    effectiveType === "image/jpg" ||
    (!file.type && !!sniffed);

  if (!typeOk && file.type) {
    return {
      ok: false,
      message: "This image format can't be read. Try JPG or PNG.",
    };
  }

  if (!typeOk && !sniffed) {
    // Allow unknown / empty type through — normalize will attempt decode
    // and surface a clear error if it fails.
  } else if (!typeOk) {
    return {
      ok: false,
      message: "This image format can't be read. Try JPG or PNG.",
    };
  }

  const limit = maxBytesForDevice();
  if (file.size > limit) {
    return {
      ok: false,
      message: `Max file size is ${Math.round(limit / (1024 * 1024))} MB.`,
    };
  }

  try {
    // Prefer createImageBitmap (matches imgly path); fall back to Image()
    const typed =
      file.type || sniffed
        ? file.type
          ? file
          : new File([file], file.name || "photo.jpg", {
              type: sniffed || "image/jpeg",
            })
        : file;

    let w = 0;
    let h = 0;
    const bitmap = await decodeToBitmap(typed);
    if (bitmap) {
      w = bitmap.width;
      h = bitmap.height;
      bitmap.bitmap.close();
    } else {
      const img = await loadImageFromBlob(typed);
      w = img.naturalWidth;
      h = img.naturalHeight;
    }

    if (w < PROCESS_LIMITS.minEdge || h < PROCESS_LIMITS.minEdge) {
      return {
        ok: false,
        message: `Image is too small (min ${PROCESS_LIMITS.minEdge}px).`,
      };
    }
    const edgeCap = PROCESS_LIMITS.maxEdge;
    if (w > edgeCap || h > edgeCap) {
      return {
        ok: false,
        message: `Max dimension is ${edgeCap}px on the long edge.`,
      };
    }
    return { ok: true, width: w, height: h, bytes: file.size };
  } catch {
    return {
      ok: false,
      message: "This image format can't be read. Try JPG or PNG.",
    };
  }
}

/**
 * Harden alpha so the download is a pure cutout (no milky fringe / noise halo).
 * When target dimensions are given, the mask is scaled back to them: with
 * `rescale: false` @imgly returns its square working resolution (1024x1024),
 * which would otherwise stretch the subject.
 */
export async function purifyCutoutPng(
  blob: Blob,
  target?: { width: number; height: number },
): Promise<Blob> {
  const img = await loadImageFromBlob(blob);
  const w = target?.width || img.naturalWidth;
  const h = target?.height || img.naturalHeight;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return blob;

  ctx.clearRect(0, 0, w, h);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, w, h);
  const imageData = ctx.getImageData(0, 0, w, h);
  const d = imageData.data;

  // Pass 1: hard alpha + kill near-black fringe that looks like dust
  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3];
    const lum = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];

    if (a < 28) {
      d[i] = 0;
      d[i + 1] = 0;
      d[i + 2] = 0;
      d[i + 3] = 0;
      continue;
    }
    if (a < 90 && lum < 40) {
      // translucent dark speckles → transparent
      d[i] = 0;
      d[i + 1] = 0;
      d[i + 2] = 0;
      d[i + 3] = 0;
      continue;
    }
    if (a > 210) {
      d[i + 3] = 255;
    } else if (a > 140) {
      d[i + 3] = Math.min(255, Math.round(a * 1.15));
    }
  }

  // Pass 2: remove isolated transparent-neighborhood speckles
  const copy = new Uint8ClampedArray(d);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = (y * w + x) * 4;
      const a = copy[i + 3];
      if (a === 0 || a > 180) continue;
      let opaque = 0;
      for (let oy = -1; oy <= 1; oy++) {
        for (let ox = -1; ox <= 1; ox++) {
          if (ox === 0 && oy === 0) continue;
          const j = ((y + oy) * w + (x + ox)) * 4;
          if (copy[j + 3] > 160) opaque++;
        }
      }
      if (opaque <= 1) {
        d[i] = 0;
        d[i + 1] = 0;
        d[i + 2] = 0;
        d[i + 3] = 0;
      }
    }
  }

  ctx.putImageData(imageData, 0, 0);
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (out) =>
        out ? resolve(out) : reject(new Error("Failed to encode cutout PNG.")),
      "image/png",
    );
  });
}

function estimatePercent(key: string, current: number, total: number): number {
  const ratio = total > 0 ? current / total : 0;
  const k = key.toLowerCase();
  if (k.includes("fetch") || k.includes("download") || k.includes("model")) {
    return Math.round(ratio * 45);
  }
  if (k.includes("compute") || k.includes("infer") || k.includes("process")) {
    return Math.round(45 + ratio * 45);
  }
  return Math.min(95, Math.round(ratio * 100));
}

function friendlyRemoveError(err: unknown): Error {
  const raw =
    err instanceof Error
      ? err.message
      : typeof err === "string"
        ? err
        : "Could not remove background. Try a smaller JPG or PNG.";
  const lower = raw.toLowerCase();
  if (
    lower.includes("could not be decoded") ||
    lower.includes("decode") ||
    lower.includes("invalid format") ||
    lower.includes("mime")
  ) {
    return new Error(
      "This image format can't be read. Try JPG or PNG.",
    );
  }
  if (lower.includes("memory") || lower.includes("allocation")) {
    return new Error("Image is too large for this device. Try a smaller photo.");
  }
  return err instanceof Error ? err : new Error(raw);
}

/**
 * On-device background removal. Image never leaves the browser.
 * Input is normalized to PNG first so mobile empty-type / odd blobs don't
 * trip @imgly's createImageBitmap decoder.
 */
export async function removeBackgroundLocal(
  image: Blob | File,
  options: RemoveOptions = {},
): Promise<{ blob: Blob; width: number; height: number }> {
  options.onProgress?.({
    key: "prepare",
    current: 0,
    total: 1,
    percent: 3,
  });

  let prepared: Blob;
  let prepW: number;
  let prepH: number;
  try {
    const normalized = await normalizeImageForProcessing(image, {
      maxEdge: maxEdgeForDevice(),
    });
    prepared = normalized.blob;
    prepW = normalized.width;
    prepH = normalized.height;
  } catch (err) {
    throw friendlyRemoveError(err);
  }

  options.onProgress?.({
    key: "prepare",
    current: 1,
    total: 1,
    percent: 8,
  });

  const { removeBackground } = await import("@imgly/background-removal");

  const configBase = {
    model: "isnet_fp16" as const,
    rescale: false,
    output: {
      format: "image/png" as const,
      quality: 1,
    },
    progress: (key: string, current: number, total: number) => {
      options.onProgress?.({
        key,
        current,
        total,
        percent: Math.max(8, estimatePercent(key, current, total)),
      });
    },
  };

  const preferCpu = isMobileClient();
  let raw: Blob;
  try {
    if (preferCpu) {
      raw = await removeBackground(prepared, { ...configBase, device: "cpu" });
    } else {
      try {
        raw = await removeBackground(prepared, {
          ...configBase,
          device: "gpu",
        });
      } catch {
        raw = await removeBackground(prepared, {
          ...configBase,
          device: "cpu",
        });
      }
    }
  } catch (err) {
    // Last resort: CPU retry after GPU/primary failure
    try {
      raw = await removeBackground(prepared, { ...configBase, device: "cpu" });
    } catch (err2) {
      throw friendlyRemoveError(err2 ?? err);
    }
  }

  options.onProgress?.({
    key: "purify",
    current: 1,
    total: 1,
    percent: 98,
  });

  const blob = await purifyCutoutPng(raw, { width: prepW, height: prepH });
  const img = await loadImageFromBlob(blob);

  options.onProgress?.({
    key: "done",
    current: 1,
    total: 1,
    percent: 100,
  });

  return {
    blob,
    width: img.naturalWidth || prepW,
    height: img.naturalHeight || prepH,
  };
}
