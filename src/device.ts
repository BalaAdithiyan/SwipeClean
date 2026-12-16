import { Capacitor, registerPlugin } from "@capacitor/core";
import { createSHA256 } from "hash-wasm";
import { type Item, allowed } from "./core";
export const native = Capacitor.getPlatform() === "android";
export const bridge = registerPlugin<any>("Clean");
export async function scan(files?: File[]) {
  const rows: Item[] = [];
  let skipped = 0;
  if (native) {
    const result = await bridge.pick();
    skipped = result.skipped;
    for (const { head, mime, ...row } of result.items) {
      if (
        allowed(
          row.name,
          mime,
          Uint8Array.from(atob(head), (s) => s.charCodeAt(0)),
        )
      )
        rows.push(row);
      else skipped++;
    }
  } else
    for (const file of files || []) {
      if (
        !allowed(
          file.name,
          file.type,
          new Uint8Array(await file.slice(0, 512).arrayBuffer()),
        )
      ) {
        skipped++;
        continue;
      }
      const digest = await createSHA256();
      digest.init();
      for (let i = 0; i < file.size; i += 1048576)
        digest.update(
          new Uint8Array(await file.slice(i, i + 1048576).arrayBuffer()),
        );
      const hash = digest.digest("hex");
      rows.push({
        id: [hash, file.name, file.lastModified].join(":"),
        name: file.name,
        size: file.size,
        hash,
      });
    }
  return { rows, skipped };
}
