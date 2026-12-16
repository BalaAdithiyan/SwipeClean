export type Item = {
  id: string;
  name: string;
  size: number;
  app?: boolean;
  days?: number;
  hash?: string;
};
export const GB = 1e9;
export function fmt(n: number) {
  return n >= GB
    ? (n / GB).toFixed(2) + " GB"
    : n >= 1e6
      ? (n / 1e6).toFixed(1) + " MB"
      : n >= 1000
        ? Math.round(n / 1000) + " KB"
        : n + " B";
}
export function classify(items: Item[], locked: string[]) {
  const seen = new Set<string>();
  const sorted = [...items].sort(
    (a, b) => Number(locked.includes(b.id)) - Number(locked.includes(a.id)),
  );
  return sorted
    .map((x) => {
      const copy = !!x.hash && seen.has(x.hash);
      if (x.hash) seen.add(x.hash);
      const original =
        !!x.hash &&
        !copy &&
        items.some((i) => i.id !== x.id && i.hash === x.hash);
      const forgotten = x.app && x.days !== undefined && x.days >= 90;
      return {
        ...x,
        original,
        copy,
        reason: original
          ? "Retained copy"
          : copy
            ? "Identical content"
            : forgotten
              ? "Unused for " + x.days + " days"
              : x.size >= 100e6
                ? "Large " + (x.app ? "app" : "file")
                : x.app
                  ? "Review usage"
                  : "Selected file",
        score: x.size * (copy ? 4 : forgotten ? 2 : 1),
      };
    })
    .sort((a, b) => b.score - a.score);
}
export function goal<T extends Item>(rows: T[], target: number) {
  let remaining = target;
  return [...rows]
    .sort((a, b) => b.size - a.size)
    .filter((x) => {
      if (remaining <= 0 || !x.size) return false;
      remaining -= x.size;
      return true;
    });
}
// Unknown formats stay out of the removal queue.
export function allowed(name: string, mime: string, b: Uint8Array) {
  if (mime.startsWith("image/") || !b.length) return false;
  const ext = name.split(".").pop()?.toLowerCase();
  const s = String.fromCharCode(...b);
  if (
    /^(GIF8|BM|RIFF....WEBP|II\*|MM\x00|....ftyp(?:hei|mif|avi))/.test(s) ||
    s.startsWith("\x89PNG") ||
    s.startsWith("\xff\xd8") ||
    /<svg/i.test(s)
  )
    return false;
  switch (ext) {
    case "pdf":
      return s.startsWith("%PDF-");
    case "zip":
    case "docx":
    case "xlsx":
    case "pptx":
    case "apk":
      return s.startsWith("PK\x03\x04");
    case "mp4":
    case "mov":
    case "m4a":
      return /^ftyp(isom|mp4[12]|M4A |qt  |avc1)/.test(s.slice(4));
    case "mp3":
      return s.startsWith("ID3") || s.startsWith("\xff\xfb");
    case "wav":
      return /^RIFF....WAVE/.test(s);
    case "ogg":
      return s.startsWith("OggS");
    case "txt":
    case "md":
    case "csv":
    case "json":
    case "log":
      return (
        !/[\x00-\x08\x0e-\x1f]/.test(s) &&
        !s.includes("ftyp") &&
        !new TextDecoder().decode(b).includes("�")
      );
    default:
      return false;
  }
}
