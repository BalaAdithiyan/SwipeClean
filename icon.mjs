import { chromium } from "playwright";
import { writeFileSync } from "node:fs";
const browser = await chromium.launch({ channel: "msedge" });
const p = await browser.newPage({ viewport: { width: 512, height: 512 } });
await p.setContent(
  '<style>body{margin:0}</style><svg viewBox="0 0 512 512"><rect width="512" height="512" fill="#096653"/><g id="mark"><path d="M86 262l118 118 215-230" fill="none" stroke="#bdfad3" stroke-width="60" stroke-linecap="round" stroke-linejoin="round"/><path d="M199 69Q205 160 290 165Q205 171 199 255Q190 171 109 165Q190 160 199 69" fill="white"/></g></svg>',
);
await p.screenshot({ path: "public/icon.png" });
for (const [dpi, size] of Object.entries({
  mdpi: 48,
  hdpi: 72,
  xhdpi: 96,
  xxhdpi: 144,
  xxxhdpi: 192,
})) {
  for (const kind of ["", "_round", "_foreground"]) {
    const w = kind === "_foreground" ? size * 2.25 : size;
    await p.setViewportSize({ width: w, height: w });
    await p
      .locator("#mark")
      .evaluate(
        (el, k) =>
          el.setAttribute(
            "transform",
            k ? "translate(110 110) scale(.57)" : "translate(51 51) scale(.8)",
          ),
        kind === "_foreground",
      );
    await p.screenshot({
      path:
        "android/app/src/main/res/mipmap-" +
        dpi +
        "/ic_launcher" +
        kind +
        ".png",
    });
  }
}
await browser.close();
