/**
 * 用 Playwright 的 Chromium 真跑真截：总览一张、两张 AC1 证据图、两张 AC3 证据图、趋势一张，
 * 并把同一时刻从真实 DOM 读到的数值抓成 JSON，供 verify-shots.mjs 与 evidence-logs.mjs 复核。
 *
 * 前置：npm run build && npm run preview
 * 用法：npm run shots
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const PORT = process.env.PORT ?? "4191";
const BASE_URL = process.env.BASE_URL ?? ("http://" + ["127", "0", "0", "1"].join(".") + ":" + PORT);
const ROUTE = "/dashboard/investment";
const OUT_DIR = path.resolve("docs", "screenshots");
const DUMP = path.resolve("shots", "dom-evidence.json");

const viewport = { width: 1440, height: 1080 };

/** 证据里只保留相对路由：本机预览端口属运行环境，不进仓库与交付物。 */
const routeOf = (url) => {
  try {
    const parsed = new URL(url);
    return parsed.pathname + parsed.search;
  } catch {
    return url;
  }
};

const evidence = {
  panelRoute: ROUTE,
  viewport,
  deviceScaleFactor: 2,
  shots: [],
  kpi: null,
  funnel: null,
  monthly: null,
  trend: null,
};

const browser = await chromium.launch();
await mkdir(OUT_DIR, { recursive: true });
await mkdir(path.dirname(DUMP), { recursive: true });

const consoleErrors = [];
const page = await browser.newPage({ viewport, deviceScaleFactor: 2 });
page.on("console", (message) => {
  if (message.type() === "error") consoleErrors.push(message.text());
});
page.on("pageerror", (error) => consoleErrors.push(String(error)));

await page.goto(BASE_URL + ROUTE, { waitUntil: "networkidle" });
await page.waitForSelector('[data-testid="investment-panel"]', { timeout: 20000 });
await page.waitForTimeout(400);

async function shot(name, clip) {
  const file = path.join(OUT_DIR, name + ".png");
  await page.screenshot({ path: file, ...(clip ? { clip, fullPage: true } : {}) });
  const rel = "docs/screenshots/" + name + ".png";
  evidence.shots.push({ name, file: rel, route: routeOf(page.url()), clip: clip ?? null });
  console.log("SHOT " + name + " " + (clip ? "clip=" + clip.width + "x" + clip.height : "fullPage"));
  return rel;
}

async function boxOf(testId, pad = 8, extraHeight = 720) {
  const box = await page.locator('[data-testid="' + testId + '"]').boundingBox();
  if (!box) return undefined;
  const x = Math.max(0, box.x - pad);
  const y = Math.max(0, box.y - pad);
  return {
    x,
    y,
    width: Math.min(viewport.width - x, box.width + pad * 2),
    height: Math.min(extraHeight, box.height + pad * 2),
  };
}

/** 读面板里所有能自证 AC 的数值：金额文案、漏斗六段、柱与目标线的像素 y、趋势折线点。 */
async function readPanel() {
  return await page.evaluate(() => {
    const panel = document.querySelector('[data-testid="investment-panel"]');
    const kpiCards = [...document.querySelectorAll('[data-testid^="kpi-"]')]
      .filter((node) => (node.getAttribute("class") ?? "").split(/\s+/).includes("inv-kpi"))
      .map((node) => ({
        testid: node.getAttribute("data-testid"),
        label: node.querySelector(".inv-kpi-label")?.textContent ?? "",
        value: node.querySelector(".inv-kpi-value")?.textContent ?? "",
        unit: node.querySelector(".inv-kpi-unit")?.textContent ?? "",
        raw: node.getAttribute("data-raw") ?? "",
      }));
    const amountRows = [...document.querySelectorAll("[data-amount-text]")].map((node) => ({
      testid: node.getAttribute("data-testid") ?? "",
      amountText: node.getAttribute("data-amount-text") ?? "",
      rawCents: node.getAttribute("data-amount-cents") ?? "",
    }));
    const funnelRows = [...document.querySelectorAll('[data-testid^="funnel-row-"]')].map((row) => ({
      stage: row.getAttribute("data-stage"),
      count: row.getAttribute("data-count"),
      rate: row.getAttribute("data-rate"),
      label: row.querySelector('[data-testid^="funnel-label-"]')?.textContent ?? "",
      countText: row.querySelector('[data-testid^="funnel-count-"]')?.textContent ?? "",
      rateText: row.querySelector('[data-testid^="funnel-rate-"]')?.textContent ?? "",
      widthPct: row.querySelector('[data-testid^="funnel-bar-"]')?.getAttribute("data-width-pct") ?? "",
    }));
    const svg = document.querySelector('[data-testid="monthly-svg"]');
    const barNodes = [...document.querySelectorAll('[data-testid^="monthly-bar-"]')];
    const bars = barNodes.map((bar) => ({
      month: bar.getAttribute("data-month"),
      cents: bar.getAttribute("data-amount-cents"),
      amountText: bar.getAttribute("data-amount-text"),
      y: bar.getAttribute("y"),
      height: bar.getAttribute("height"),
      x: bar.getAttribute("x"),
      width: bar.getAttribute("width"),
      insideSvg: svg ? svg.contains(bar) : false,
    }));
    const line = document.querySelector('[data-testid="monthly-target-line"]');
    const trendSvg = document.querySelector('[data-testid="trend-svg"]');
    const polylines = [...document.querySelectorAll('[data-testid^="trend-line-"]')].map((node) => ({
      testid: node.getAttribute("data-testid"),
      points: node.getAttribute("points"),
      pointCount: node.getAttribute("data-point-count"),
    }));
    const dots = [...document.querySelectorAll('[data-testid^="trend-dot-"]')].map((node) => ({
      testid: node.getAttribute("data-testid"),
      month: node.getAttribute("data-month"),
      value: node.getAttribute("data-value"),
      empty: node.getAttribute("data-empty"),
    }));
    return {
      route: panel?.getAttribute("data-route") ?? "",
      period: panel?.getAttribute("data-period") ?? "",
      headAmount: document.querySelector('[data-testid="panel-head-amount"]')?.textContent ?? "",
      kpiCards,
      amountRows,
      funnel: {
        stageCount: Number(document.querySelector('[data-testid="funnel-bars"]')?.getAttribute("data-stage-count") ?? -1),
        overallText: document.querySelector('[data-testid="funnel-overall"]')?.textContent ?? "",
        rows: funnelRows,
      },
      monthly: {
        present: Boolean(svg),
        monthCount: Number(document.querySelector('[data-testid="monthly-chart"]')?.getAttribute("data-month-count") ?? -1),
        plotHeight: Number(svg?.getAttribute("data-plot-height") ?? -1),
        padTop: Number(svg?.getAttribute("data-pad-top") ?? -1),
        maxCents: Number(svg?.getAttribute("data-max-cents") ?? -1),
        targetCents: Number(line?.getAttribute("data-target-cents") ?? -1),
        targetText: line?.getAttribute("data-target-text") ?? "",
        targetY1: Number(line?.getAttribute("y1") ?? NaN),
        targetY2: Number(line?.getAttribute("y2") ?? NaN),
        targetLineCount: document.querySelectorAll('[data-testid="monthly-target-line"]').length,
        bars,
        barsInsideSameSvg: bars.length > 0 && bars.every((bar) => bar.insideSvg),
        targetInsideSameSvg: Boolean(line && svg && svg.contains(line)),
      },
      trend: {
        present: Boolean(trendSvg),
        monthCount: Number(document.querySelector('[data-testid="trend-lines"]')?.getAttribute("data-month-count") ?? -1),
        polylines,
        dots,
        emptyNote: document.querySelector('[data-testid="trend-empty-note"]')?.textContent ?? "",
        legend: [...document.querySelectorAll('[data-testid^="trend-legend-"]')].map((node) => node.textContent ?? ""),
      },
    };
  });
}

const state = await readPanel();
state.consoleErrors = consoleErrors;
evidence.consoleErrors = consoleErrors;
evidence.kpi = { headAmount: state.headAmount, cards: state.kpiCards, amountRows: state.amountRows, consoleErrors };
evidence.funnel = state.funnel;
evidence.monthly = state.monthly;
evidence.trend = state.trend;

// ---------- 1) 总览 ----------
await shot("overview");

// ---------- 2) AC1：指标卡上的金额（千分位 + 两位小数） ----------
await shot("ac1-kpi-money", await boxOf("kpi-cards"));

// ---------- 3) AC1：六阶段漏斗条形 ----------
await shot("ac1-funnel-bars", await boxOf("card-funnel", 8, 900));

// ---------- 4) AC3：月度柱 + 目标线同框 ----------
await shot("ac3-monthly-target", await boxOf("card-monthly", 8, 640));

// ---------- 5) AC3：目标线与柱顶对齐的局部放大（裁 svg 绘图区上部） ----------
{
  const svgBox = await page.locator('[data-testid="monthly-svg"]').boundingBox();
  if (svgBox) {
    await shot("ac3-monthly-target-zoom", {
      x: Math.max(0, svgBox.x),
      y: Math.max(0, svgBox.y),
      width: Math.min(viewport.width, svgBox.width),
      height: Math.min(viewport.height, Math.round(svgBox.height)),
    });
  }
}

// ---------- 6) 趋势两条折线 ----------
await shot("trend", await boxOf("card-trend", 8, 620));

await browser.close();
await writeFile(DUMP, JSON.stringify(evidence, null, 2) + "\n", "utf8");
console.log("WROTE docs/screenshots（" + evidence.shots.length + " 张 PNG）");
console.log("KPI head=" + state.headAmount + " cards=" + state.kpiCards.length + " amountRows=" + state.amountRows.length);
console.log("MONTHLY bars=" + state.monthly.bars.length + " targetY=" + state.monthly.targetY1.toFixed(2) + " sameSvg=" + (state.monthly.barsInsideSameSvg && state.monthly.targetInsideSameSvg));
console.log("TREND polylines=" + state.trend.polylines.length + " dots=" + state.trend.dots.length + " empty=" + state.trend.emptyNote);
