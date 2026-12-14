import { chromium } from "playwright";
import { readFileSync, mkdirSync, copyFileSync } from "node:fs";
import { resolve } from "node:path";
const out = resolve(process.argv[2] || "media");
mkdirSync(out, { recursive: true });
mkdirSync("docs/screenshots", { recursive: true });
for (const file of [
  "scope",
  "qualification",
  "crm",
  "proposal",
  "recovery",
  "activity",
]) {
  copyFileSync(
    "work/v2/screen-" + file + ".png",
    "docs/screenshots/" + file + ".png",
  );
}
const data = (file, type) =>
  "data:" + type + ";base64," + readFileSync(file).toString("base64");
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
await page.setContent(`<style>
@font-face{font-family:Inter;src:url(${data("dist/inter.woff2", "font/woff2")})}
*{box-sizing:border-box}
body{margin:0;color:white;background:radial-gradient(ellipse at 80% 35%,#362868 0%,#111c39 35%,#070e1b 73%);font:36px Inter;width:1920px;height:1080px;overflow:hidden}
main{padding:90px 0 0 116px}
header{display:flex;align-items:center;font-size:50px;letter-spacing:-2px;font-weight:700;gap:12px}
header span{font-size:31px;letter-spacing:3px;margin-left:18px;padding-left:25px;border-left:2px solid #627195;color:#c4b0ff}
header img{width:92px;height:92px;margin-left:-14px}
h1{font-size:134px;line-height:1.01;letter-spacing:-7px;margin:134px 0 48px;font-weight:760}
em{font-style:normal;color:#c5adff}
p{font-size:48px;letter-spacing:-1.6px;line-height:1.25;color:#e1e9fa}
aside{position:absolute;top:122px;left:947px;width:850px;height:829px;background:#0d1727;border:2px solid #526181;border-radius:28px;box-shadow:0 40px 100px #03081980;overflow:hidden}
aside img{width:1900px;position:absolute;left:-879px;top:-232px}
footer{position:absolute;bottom:129px;display:flex;align-items:center;gap:22px;color:#c4cde1;font-size:30px}
aside:after{content:"Live AI  /  Synthetic data  /  Local Supabase";position:absolute;bottom:42px;left:38px;font-size:23px;color:#c5adff}footer:before{content:'';width:65px;height:4px;background:#d4af37}
</style><main><header><img src="${data("src/mark.svg", "image/svg+xml")}">Tech Tupã <span>PIC</span></header><h1>AI Sales<br><em>Agent</em></h1>
<p>From Lead Qualification<br>to Commercial Proposal</p><aside><img src="${data("docs/screenshots/recovery.png", "image/png")}"></aside><footer>Hugo Moraes Neto</footer></main>`);
await page.evaluate(() => document.fonts.ready);
await page
  .locator("header img")
  .screenshot({ path: "work/mark.png", omitBackground: true });
await page.screenshot({ path: out + "/Reworkio-Cover.png" });
copyFileSync(out + "/Reworkio-Cover.png", "docs/screenshots/cover.png");
await page.setViewportSize({ width: 1920, height: 1080 });
await page.screenshot({ path: out + "/YouTube-Thumbnail.jpg", quality: 95 });
copyFileSync(out + "/Reworkio-Cover.png", out + "/GitHub-Cover.png");
await browser.close();
