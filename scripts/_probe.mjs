import { chromium } from "playwright";
const b = await chromium.launch();
const page = await b.newPage({ viewport: { width: 1440, height: 1080 }, deviceScaleFactor: 2 });
await page.goto("http://localhost:4191/dashboard/investment", { waitUntil: "networkidle" });
await page.waitForSelector('[data-testid="investment-panel"]');
await page.waitForTimeout(500);
const info = await page.evaluate(() => {
  const ids = ["card-monthly","card-trend","trend-svg","monthly-svg","trend-lines"];
  const out = {};
  for (const id of ids) { const el = document.querySelector(`[data-testid="${id}"]`); if(!el){out[id]=null;continue;} const r=el.getBoundingClientRect(); out[id]={w:Math.round(r.width),h:Math.round(r.height),top:Math.round(r.top)}; }
  out.docHeight = document.documentElement.scrollHeight;
  return out;
});
console.log(JSON.stringify(info,null,2));
await b.close();
