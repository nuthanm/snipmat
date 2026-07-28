export const PROCESS_LIMITS = {
  /** Max upload size */
  maxBytes: 12 * 1024 * 1024,
  /** Longest edge in pixels (keeps aspect; never upscales) */
  maxEdge: 4096,
  /** Reject tiny / invalid images */
  minEdge: 64,
  acceptMime: ["image/png", "image/jpeg", "image/webp"] as const,
};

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

export async function validateImageFile(file: File): Promise<ValidateOk | ValidateErr> {
  if (!PROCESS_LIMITS.acceptMime.includes(file.type as (typeof PROCESS_LIMITS.acceptMime)[number])) {
    return { ok: false, message: "Use PNG, JPG, or WEBP only." };
  }
  if (file.size > PROCESS_LIMITS.maxBytes) {
    return {
      ok: false,
      message: `Max file size is ${Math.round(PROCESS_LIMITS.maxBytes / (1024 * 1024))} MB.`,
    };
  }

  try {
    const img = await loadImageFromBlob(file);
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    if (w < PROCESS_LIMITS.minEdge || h < PROCESS_LIMITS.minEdge) {
      return {
        ok: false,
        message: `Image is too small (min ${PROCESS_LIMITS.minEdge}px).`,
      };
    }
    if (w > PROCESS_LIMITS.maxEdge || h > PROCESS_LIMITS.maxEdge) {
      return {
        ok: false,
        message: `Max dimension is ${PROCESS_LIMITS.maxEdge}px on the long edge.`,
      };
    }
    return { ok: true, width: w, height: h, bytes: file.size };
  } catch {
    return { ok: false, message: "Could not read that image file." };
  }
}

/**
 * Harden alpha so the download is a pure cutout (no milky fringe / noise halo).
 * Keeps original pixel dimensions.
 */
export async function purifyCutoutPng(blob: Blob): Promise<Blob> {
  const img = await loadImageFromBlob(blob);
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return blob;

  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0);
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
      (out) => (out ? resolve(out) : reject(new Error("Failed to encode cutout PNG."))),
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

/**
 * On-device background removal. Image never leaves the browser.
 * Output is a purified PNG at the source pixel size (rescale: false).
 */
export async function removeBackgroundLocal(
  image: Blob | File,
  options: RemoveOptions = {},
): Promise<{ blob: Blob; width: number; height: number }> {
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
        percent: estimatePercent(key, current, total),
      });
    },
  };

  let raw: Blob;
  try {
    raw = await removeBackground(image, { ...configBase, device: "gpu" });
  } catch {
    raw = await removeBackground(image, { ...configBase, device: "cpu" });
  }

  options.onProgress?.({
    key: "purify",
    current: 1,
    total: 1,
    percent: 98,
  });

  const blob = await purifyCutoutPng(raw);
  const img = await loadImageFromBlob(blob);

  options.onProgress?.({
    key: "done",
    current: 1,
    total: 1,
    percent: 100,
  });

  return {
    blob,
    width: img.naturalWidth,
    height: img.naturalHeight,
  };
}
