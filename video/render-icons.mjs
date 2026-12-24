import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright-core";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const iconsDir = path.resolve(__dirname, "..", "public", "icons");
const svgUrl = pathToFileURL(path.join(iconsDir, "icon.svg")).href;

const browser = await chromium.launch({
  executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  headless: true,
});

for (const size of [192, 512]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(
    `<body style="margin:0;background:transparent;"><img src="${svgUrl}" width="${size}" height="${size}" style="display:block;" /></body>`,
  );
  await page.screenshot({
    path: path.join(iconsDir, `icon-${size}.png`),
    omitBackground: true,
  });
  await page.close();
}

await browser.close();
console.log("Generated icon-192.png and icon-512.png");
