import { test } from "node:test";
import assert from "node:assert/strict";
import { allowed, goal, classify, fmt, GB } from "../src/core";
test("photo shield", () => {
  for (const header of [
    "GIF89a",
    "\xff\xd8\xff",
    "\x89PNG",
    "RIFF1234WEBP",
    "<svg>",
    "0000ftypheic",
  ])
    assert.equal(
      allowed(
        "image.txt",
        "",
        Uint8Array.from(header, (c) => c.charCodeAt(0)),
      ),
      false,
    );
  const b = new TextEncoder().encode("%PDF-1.4");
  assert.ok(allowed("a.pdf", "application/pdf", b));
  assert.ok(
    !allowed("a.pdf", "image/jpeg", b) &&
      !allowed("a.png", "", b) &&
      !allowed("a.bin", "", b),
  );
});
test("keep a protected original, order by savings", () => {
  const rows = [1, 2, 3].map((x) => ({
    id: String(x),
    name: "a",
    size: x === 3 ? 500 : 100,
    hash: x === 3 ? "b" : "a",
  }));
  const r = classify(rows, ["2"]);
  assert.equal(r.find((x) => x.original)?.id, "2");
  assert.equal(r.filter((x) => x.copy).length, 1);
  assert.deepEqual(
    goal(rows, 450).map((i) => i.id),
    ["3"],
  );
  assert.equal(fmt(GB), "1.00 GB");
});
