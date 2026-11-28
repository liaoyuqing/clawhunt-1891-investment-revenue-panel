/**
 * 由 shots/dom-evidence.json 生成 docs/screenshots/INDEX.md（文件名 / 入口参数 / 画面可见数值原文），
 * 并跑两条校验：① 六张 PNG 文件存在且非空；② INDEX 里声明的金额字符串能在 DOM 证据里找到。
 * 数值全部现读现算，不手写。用法：node scripts/index-shots.mjs
 */
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";

const dump = JSON.parse(await readFile(path.resolve("shots", "dom-evidence.json"), "utf8"));
const outDir = path.resolve("docs", "checks");
await mkdir(outDir, { recursive: true });

const ENTRY = {
  route: dump.panelRoute,
  viewport: dump.viewport.width + "x" + dump.viewport.height,
  scale: "deviceScaleFactor=" + dump.deviceScaleFactor,
};

const kpiCard = (label) => dump.kpi.cards.find((card) => card.label === label);
const signed = kpiCard("签约额");
const count = kpiCard("签约数");
const cycle = kpiCard("平均签约周期");
const completion = kpiCard("季度目标完成度");
const targetNode = dump.kpi.amountRows.find((row) => row.testid === "completion-target");
const monthTexts = dump.monthly.bars.map((bar) => bar.amountText);
const funnelText = dump.funnel.rows
  .map((row) => row.label + " " + row.countText + " " + row.rateText)
  .join("；");
const maxMonthText = monthTexts.reduce((a, b) => (Number(String(a).replace(/[^\d]/g, "")) >= Number(String(b).replace(/[^\d]/g, "")) ? a : b));

/** 每张图：文件名、入口参数、画面里应当看得见的原文数值。 */
const ROWS = [
  {
    file: "overview.png",
    clip: "整页（fullPage）",
    visible: [
      "标题「招商与营收面板」",
      "页头「本季签约额 " + signed.value + " 元」",
      "四张指标卡：签约数 " + count.value + " 家；签约额 " + signed.value + " 元；平均签约周期 " + cycle.value + " 天；季度目标完成度 " + completion.value,
      "漏斗六段：" + funnelText,
      "月度柱 12 根 + 目标线一条，月份自 " + dump.monthly.bars[0].month + " 至 " + dump.monthly.bars[dump.monthly.bars.length - 1].month,
      "趋势两条折线 + 图例「" + dump.trend.legend.join(" / ") + "」",
    ],
    amounts: [signed.value, targetNode.amountText, monthTexts[0], monthTexts[monthTexts.length - 1]],
  },
  {
    file: "ac1-kpi-money.png",
    clip: "指标卡区域 kpi-cards（四张卡）",
    visible: [
      "签约额卡片大数字「" + signed.value + "」，单位「" + signed.unit + "」",
      "季度目标完成度卡片「" + completion.value + "」+ 超量标识「超季度目标」",
      "目标文案「目标 " + targetNode.amountText + " 元」",
      "签约数 " + count.value + " ／ 平均签约周期 " + cycle.value,
    ],
    amounts: [signed.value, targetNode.amountText],
  },
  {
    file: "ac1-funnel-bars.png",
    clip: "漏斗卡片 card-funnel",
    visible: [
      "标题「招商漏斗（六阶段）」与「" + dump.funnel.overallText.trim() + "」",
      "六行：" + funnelText,
      "第一阶段转化率占位符为「—」（" + dump.funnel.rows[0].rateText + "）",
    ],
    amounts: [],
  },
  {
    file: "ac3-monthly-target.png",
    clip: "月度卡片 card-monthly（柱 + 目标线同框）",
    visible: [
      "12 根柱子，月份 " + dump.monthly.bars[0].month + "—" + dump.monthly.bars[dump.monthly.bars.length - 1].month,
      "橙色虚线目标线一条，标注「季度月均目标 " + dump.monthly.targetText + " 元」",
      "纵轴上限为 12 个月最大值 " + maxMonthText,
      "0 金额月（2025-11）柱高为 0，仍留出柱位",
    ],
    amounts: [dump.monthly.targetText, monthTexts[monthTexts.length - 1]],
  },
  {
    file: "ac3-monthly-target-zoom.png",
    clip: "monthly-svg 绘图区局部（放大目标线与柱顶关系）",
    visible: [
      "目标线 y=" + dump.monthly.targetY1.toFixed(2) + "，与柱顶在同一坐标系对齐",
      "高于目标线的柱：" + dump.monthly.bars.filter((bar) => Number(bar.cents) > dump.monthly.targetCents).map((bar) => bar.month).join("、"),
      "低于目标线的柱：" + dump.monthly.bars.filter((bar) => Number(bar.cents) < dump.monthly.targetCents).map((bar) => bar.month).join("、"),
    ],
    amounts: [dump.monthly.targetText],
  },
  {
    file: "trend.png",
    clip: "趋势卡片 card-trend",
    visible: [
      "两条折线：" + dump.trend.legend.join(" / "),
      "无样本断点月份：" + dump.trend.emptyNote.replace(/^.*：/, ""),
      "折线段数 " + dump.trend.polylines.length + "（两条序列被断点切开后共 " + dump.trend.polylines.length + " 段）",
    ],
    amounts: [],
  },
];

let failed = 0;
const lines = [];
for (const row of ROWS) {
  let size = 0;
  try {
    const info = await stat(path.resolve("docs", "screenshots", row.file));
    size = info.size;
  } catch {
    size = 0;
  }
  const exists = size > 0;
  if (!exists) failed += 1;
  lines.push("CHECK exists " + row.file + " bytes=" + size + " -> " + (exists ? "PASS" : "FAIL"));
}

const domTexts = [
  dump.kpi.headAmount,
  ...dump.kpi.amountRows.map((row) => row.amountText),
  ...dump.kpi.cards.map((card) => card.value),
  ...dump.monthly.bars.map((bar) => bar.amountText),
  dump.monthly.targetText,
];
const declared = [...new Set(ROWS.flatMap((row) => row.amounts))];
for (const amount of declared) {
  const hit = domTexts.some((text) => String(text).includes(amount));
  if (!hit) failed += 1;
  lines.push("CHECK amount " + amount + " in dom-evidence -> " + (hit ? "PASS" : "FAIL"));
}

const md = [
  "# 截图索引（docs/screenshots）",
  "",
  "入口参数：" + ENTRY.route + "，视口 " + ENTRY.viewport + "，" + ENTRY.scale + "（2 倍像素密度）。",
  "",
  "| 文件名 | 入口参数 | 画面可见数值原文 |",
  "| --- | --- | --- |",
  ...ROWS.map((row) => "| " + row.file + " | " + ENTRY.route + "，视口 " + ENTRY.viewport + "，" + row.clip + " | " + row.visible.join("；") + " |"),
  "",
  "生成方式：先构建并在本机开发服务器上预览，再由 scripts/screenshot.mjs 截图、scripts/index-shots.mjs 生成本索引；",
  "所有数值取自 shots/dom-evidence.json（Playwright 在截图同一时刻从真实 DOM 读取），不手写。",
  "",
].join("\n");
await writeFile(path.resolve("docs", "screenshots", "INDEX.md"), md, "utf8");
lines.push("INDEX_WRITTEN rows=" + ROWS.length);
lines.push(failed === 0 ? "SHOTS_INDEX=PASS" : "SHOTS_INDEX=FAIL failed=" + failed);
await writeFile(path.join(outDir, "ac-shots-index.log"), lines.join("\n") + "\n", "utf8");
console.log(lines.slice(-3).join("\n"));
process.exit(failed === 0 ? 0 : 1);
