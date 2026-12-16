import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
const browser = await (process.env.WEBKIT ? webkit : chromium).launch(
  process.env.WEBKIT ? {} : { channel: "msedge" },
);
try {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    colorScheme: "light",
  });
  const page = await context.newPage();
  page.setDefaultTimeout(6000);
  page.on("pageerror", console.error);
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const capture = async (name) => {
    if (!process.env.WEBKIT)
      await page.screenshot({ path: "screenshots/" + name + ".png" });
  };
  await page.goto(process.env.URL || "http://127.0.0.1:4187/");
  await click("iPhone");
  await click("Got it");
  await click("Set up storage");
  await page.locator("[name=number]").fill("128");
  await page.locator("[name=used]").fill("98");
  await click("Save");
  await page.getByText("30.00 GB").waitFor();
  await capture("home");
  await click("Add app");
  await page.locator("[name=name]").fill("Trail Maps");
  await page.locator("[name=number]").fill("3.2");
  await click("Save");
  const file = (name) => ({
    name,
    mimeType: "text/plain",
    buffer: Buffer.from("shopping list"),
  });
  await page
    .locator("input[type=file]")
    .setInputFiles([
      file("list.txt"),
      file("copy.txt"),
      file("photo.jpg"),
      { ...file("renamed.txt"), buffer: Buffer.from([255, 216, 255, 0]) },
    ]);
  await page.getByText("3 items").waitFor();
  await click("Protect Trail Maps");
  await page.getByText("Start swiping · 1").waitFor();
  await click("Protect Trail Maps");
  await page.getByText("Start swiping · 2").click();
  await page.locator("aside").waitFor({ state: "hidden" });
  await capture("deck");
  const swipe = async (x, y) => {
    const box = await page.locator(".card").boundingBox();
    const a = box.x + box.width / 2,
      b = box.y + box.height / 2;
    await page.mouse.move(a, b);
    await page.mouse.down();
    await page.mouse.move(a + x, b + y, { steps: 5 });
    await page.mouse.up();
  };
  await swipe(120, 0);
  await page.getByText("1 left").waitFor();
  await click("Undo");
  await swipe(0, -100);
  await page.getByText("1 left").waitFor();
  await click("Undo");
  await swipe(-120, 0);
  await click("Remove");
  await page.getByText("All sorted").waitFor();
  await page.getByText(/Review queue ·/).click();
  assert.equal(await page.getByRole("checkbox").count(), 2);
  await page.getByRole("checkbox").first().check();
  await capture("review");
  await click("Record completed items");
  await click("Cancel");
  await click("Record completed items");
  await click("Confirm log");
  await page.getByText("1 unconfirmed or skipped.", { exact: false }).waitFor();
  await click("Journey");
  await page.getByText("1 cleanup session").waitFor();
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await context.setOffline(true);
  await page.reload();
  await page.getByText("30.00 GB").waitFor();
  await click("Toggle theme");
  assert.equal(await page.locator(".dark").count(), 1);
  await click("Journey");
  await page.getByText("1 cleanup session").waitFor();
  console.log(
    "PASS: app, file filters, duplicates, gestures, undo, confirmation, history, offline reload",
  );
} finally {
  await browser.close();
}
