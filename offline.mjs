import { readFileSync, writeFileSync, readdirSync } from "node:fs";
const files = [
  "./",
  "./index.html",
  "./icon.png",
  "./manifest.webmanifest",
  ...readdirSync("dist/assets").map((n) => "./assets/" + n),
];
writeFileSync(
  "dist/sw.js",
  readFileSync("dist/sw.js", "utf8")
    .replace("BUILD_ID", Date.now())
    .replace("ASSET_LIST", JSON.stringify(files)),
);
