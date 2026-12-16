import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
const adb = (...args) => execFileSync("adb", args, { encoding: "utf8" }).trim();
assert.equal(process.env.GITHUB_ACTIONS, "true");
assert.equal(adb("shell", "getprop", "ro.kernel.qemu"), "1");
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const [target] = await fetch("http://127.0.0.1:9222/json/list").then((r) =>
  r.json(),
);
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.onopen = resolve;
  socket.onerror = reject;
});
let id = 0;
function evaluate(expression) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(Error("WebView timeout")), 12000);
    socket.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.id !== id) return;
      clearTimeout(timer);
      resolve(data.result.result.value);
    };
    socket.send(
      JSON.stringify({
        id: ++id,
        method: "Runtime.evaluate",
        params: { expression, returnByValue: true },
      }),
    );
  });
}
async function click(text) {
  console.log("Tap", text);
  const label = String(text).startsWith("/") ? "Review queue ·" : text;
  for (let i = 0; i < 40; i++) {
    const result = await evaluate(
      `(()=>{const b=[...document.querySelectorAll('button')].find(el=>!el.disabled&&el.innerText.trim().startsWith(${JSON.stringify(label)})); if(!b)return false;b.click();return true})()`,
    );
    if (result) return;
    await wait(350);
  }
  throw Error("Missing button " + text);
}
async function androidTap(pattern) {
  for (let attempt = 0; attempt < 4; attempt++) {
    await wait(1200);
    adb("shell", "uiautomator", "dump", "/sdcard/window.xml");
    const xml = adb("shell", "cat", "/sdcard/window.xml");
    const labels = [];
    for (const [, text, l, t, r, b] of xml.matchAll(
      / text="([^"]*)"[^>]*?bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/g,
    )) {
      if (text) labels.push(text);
      if (pattern.test(text)) {
        adb(
          "shell",
          "input",
          "tap",
          String(Math.floor((+l + +r) / 2)),
          String(Math.floor((+t + +b) / 2)),
        );
        return;
      }
    }
    console.log(labels);
  }
  throw Error("Missing Android prompt " + pattern);
}
try {
  await click("Scan apps");
  await click("SwipeFixture");
  await click("Remove");
  await click(/^Review queue ·/);
  await click("Review removal");
  await click("Confirm removal");
  await androidTap(/^(OK|Uninstall)$/i);
  await wait(3000);
  assert.equal(
    adb("shell", "pm", "list", "packages", "org.example.swipefixture"),
    "",
  );
  console.log("Uninstall verified");
  await click("Home");
  await click("Select files");
  await androidTap(/^SwipeCheck(\.txt)?$/i);
  await click("SwipeCheck.txt");
  await click("Remove");
  await click(/^Review queue ·/);
  await click("Review removal");
  await click("Confirm removal");
  await wait(3000);
  assert.ok(!adb("shell", "ls", "/sdcard/Download").includes("SwipeCheck.txt"));
  console.log("File removal verified");
} finally {
  console.log(await evaluate("document.body.innerText"));
  socket.close();
}
