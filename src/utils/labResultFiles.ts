const labResultMimeTypes = new Map([
  ["pdf", "application/pdf"],
  ["jpg", "image/jpeg"],
  ["jpeg", "image/jpeg"],
  ["png", "image/png"],
  ["webp", "image/webp"],
  ["gif", "image/gif"],
]);

export const labResultFileAccept = Array.from(labResultMimeTypes.keys(), (ext) => `.${ext}`).join(",");

function getExtension(path: string) {
  return path.match(/\.([a-z0-9]+)$/i)?.[1].toLowerCase() ?? "";
}

export function isAllowedLabUpload(file: File) {
  const mimeType = labResultMimeTypes.get(getExtension(file.name));
  return mimeType !== undefined && (!file.type || file.type === mimeType);
}

export function getLabResultFile(url: string) {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;

    const extension = getExtension(parsed.pathname);
    if (!labResultMimeTypes.has(extension)) return null;

    return {
      url: parsed.href,
      kind: extension === "pdf" ? "pdf" : "image",
      extension,
    };
  } catch {
    return null;
  }
}

export function isSupportedLabResult(result: { labResult: string }) {
  return getLabResultFile(result.labResult) !== null;
}
