// End-to-end smoke test of the main demo path in real Chrome with a fake camera.
// Run with the dev server up: node tests/e2e/smoke.mjs [baseUrl]
import { chromium } from "playwright-core";

const base = process.argv[2] ?? "http://localhost:3000";
const shots = process.env.SHOTS ?? "";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"],
});
const ctx = await browser.newContext({ viewport: { width: 412, height: 900 }, permissions: ["camera", "microphone"], ignoreHTTPSErrors: true });
await ctx.addInitScript(() => localStorage.setItem("fitbuddy:tour-done", "1"));
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
page.on("console", (m) => m.type() === "error" && errors.push(`console: ${m.text()}`));
page.on("response", (r) => r.status() >= 400 && errors.push(`http ${r.status()}: ${r.url()}`));

const step = async (name, fn) => {
  await fn();
  if (shots) await page.screenshot({ path: `${shots}/${name}.png`, fullPage: true });
  console.log(`ok - ${name}`);
};

await step("camera closes when selfie is skipped during permission prompt", async () => {
  const racePage = await ctx.newPage();
  await racePage.addInitScript(() => {
    const getUserMedia = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    let release;
    window.releasePendingCamera = () => release?.();
    navigator.mediaDevices.getUserMedia = (constraints) =>
      new Promise((resolve, reject) => {
        release = () =>
          getUserMedia(constraints).then(
            (stream) => {
              window.testCameraStream = stream;
              resolve(stream);
            },
            reject,
          );
      });
  });
  try {
    await racePage.goto(base);
    await racePage.waitForFunction(() => typeof window.releasePendingCamera === "function");
    await racePage.locator("[data-next]").click();
    await racePage.locator("[data-hours]").waitFor();
    await racePage.evaluate(() => window.releasePendingCamera());
    await racePage.waitForFunction(() => window.testCameraStream?.getTracks()[0]?.readyState === "ended", null, { timeout: 5000 });
  } finally {
    await racePage.close();
  }
});

await step("01-selfie", async () => {
  await page.goto(base);
  await page.getByRole("button", { name: /Take selfie/i }).waitFor();
  await page.waitForTimeout(1500);
  await page.getByRole("button", { name: /Take selfie/i }).click();
  await page.getByRole("button", { name: "Looks good!" }).waitFor({ timeout: 15000 });
  await page.getByRole("button", { name: "Looks good!" }).click();
});
await step("02-about", async () => {
  await page.locator('[data-pain="neck"]').click();
  await page.getByRole("button", { name: "Next" }).click();
});
await step("03-goal", async () => {
  await page.getByPlaceholder("Your name").fill("Shawn");
  await page.getByRole("button", { name: "Let's go!" }).click();
  await page.locator("[data-next-step]").waitFor();
});
await step("04-today", async () => {
  await page.locator("[data-next-step]").waitFor();
  await page.getByText("Stand up now").waitFor();
  await page.locator("[data-add-water]").waitFor();
});
await step("05-quicklog", async () => {
  await page.locator("[data-buddy]").first().click();
  await page.getByRole("button", { name: "Log water", exact: true }).click();
  await page.getByText("Poli! Hydrated").waitFor();
  await page.getByRole("button", { name: "Close Quick Log" }).click();
});
await step("06-setup", async () => {
  await page.locator("[data-go=desk]").click(); // Stand up now: quick 1-min snack
  await page.waitForURL(/setup\?mode=desk&quick=1/);
});
await step("07-workout", async () => {
  // The quick snack starts by itself once the camera is ready.
  await page.getByText("Up next").waitFor();
  await page.waitForTimeout(5000);
});
await step("08-summary", async () => {
  await page.getByRole("button", { name: /Finish now/i }).click();
  await page.getByText(/Poli! Adipoli!|Level|No worries, eda!/i).first().waitFor();
});
await step("09-day", async () => {
  await page.goto(`${base}/#/day`);
  await page.getByRole("heading", { name: "Progress" }).waitFor();
  await page.locator("[data-week-trend]").waitFor();
});
await step("10-profile", async () => {
  await page.goto(`${base}/#/profile`);
  await page.getByText("This week").waitFor();
});
await step("11-settings", async () => {
  await page.goto(`${base}/#/settings`);
  await page.getByText("Coach language").waitFor();
});
await step("12-help", async () => {
  await page.goto(`${base}/#/help?kind=blocked`);
  await page.getByText("I can't see you yet!").waitFor();
});
await step("13-buddy", async () => {
  await page.goto(`${base}/#/today`);
  await page.locator('[data-tab="buddy"]').click();
  await page.getByText("Call my buddy now").waitFor();
  await page.locator("[data-promises]").waitFor();
  await page.locator("[data-partner]").waitFor();
});

await step("14-coach-hub", async () => {
  await page.goto(`${base}/#/today`);
  await page.locator('[data-tab="coach"]').click();
  await page.getByText("Office workout").waitFor();
  await page.locator('[data-hub="games"]').click();
  await page.getByText("Pick your game").waitFor();
  await page.locator("[data-close]").first().click();
  await page.getByText("Office workout").waitFor();
  await page.locator('[data-hub="desk"]').click();
  await page.locator("[data-back]").click();
  await page.getByText("Office workout").waitFor();
});

await browser.close();
const real = errors.filter((e) => !/favicon|TensorFlow Lite XNNPACK|^console: INFO/.test(e));
if (real.length) {
  console.error("Errors in the browser:\n" + real.join("\n"));
  process.exit(1);
}
console.log("smoke test passed");
