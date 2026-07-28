export type RemoveProgress = {
  key: string;
  current: number;
  total: number;
};

export type RemoveOptions = {
  onProgress?: (progress: RemoveProgress) => void;
};

/**
 * On-device background removal via @imgly/background-removal.
 * Image never leaves the browser.
 */
export async function removeBackgroundLocal(
  image: Blob | File | string,
  options: RemoveOptions = {},
): Promise<Blob> {
  const { removeBackground } = await import("@imgly/background-removal");

  return removeBackground(image, {
    model: "isnet_quint8",
    output: {
      format: "image/png",
      quality: 0.9,
    },
    progress: (key, current, total) => {
      options.onProgress?.({ key, current, total });
    },
  });
}
