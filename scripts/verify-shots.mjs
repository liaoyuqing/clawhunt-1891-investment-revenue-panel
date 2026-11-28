/**
 * 复核截图与画面数值：PNG 魔数与字节数、控制台错误数、
 * AC1 的金额形状与出现次数、AC3 的「柱顶 y 与目标线 y 出自同一个 y 比例并在同一个 svg 内」。
 * 末行输出 VERIFY_SHOTS=PASS 或 FAIL。
 */
import { readFile, stat } from "node:fs/promises";
import path from "node:path";

const DUMP = path.resolve("shots", "dom-evidence.json");
const dump = JSON.parse(await readFile(DUMP, "utf8"));
const byName = new Map(dump.shots.map((item) => [item.name, item]));

const REQUIRED = [
  "overview",
  "ac1-kpi-money",
  "ac1-funnel-bars",
  "ac3-monthly-target",
  "ac3-monthly-target-zoom",
  "trend",
];

let failed = 0;
const ok = (message) => console.log("OK   " + message);
const bad = (message) => {
  failed += 1;
  console.log("FAIL " + message);
};
const check = (condition, message) => (condition ? ok(message) : bad(message));
const NEAR = (a, b, tol = 0.5) => Math.abs(a - b) <= tol;

for (const name of REQUIRED) {
  const item = byName.get(name);
  if (!item) {
    bad(name + " 缺失于 dom-evidence.json");
    continue;
  }
  const info = await stat(path.resolve(item.file));
  const head = (await readFile(path.resolve(item.file))).subarray(0, 8).toString("hex");
  check(head === "89504e470d0a1a0a", name + " 是 PNG（魔数 " + head + "），字节数 " + info.size);
  check(info.size > 20000, name + " 字节数 > 20000（实际 " + info.size + "）");
}

check(dump.consoleErrors.length === 0, "整页控制台错误数 = 0（实际 " + dump.consoleErrors.length + "）");
check(dump.deviceScaleFactor === 2, "截图按 2 倍像素密度输出（deviceScaleFactor=" + dump.deviceScaleFactor + "）");
check(dump.viewport.width === 1440 && dump.viewport.height === 1080, "视口 1440x1080（实际 " + dump.viewport.width + "x" + dump.viewport.height + "）");

// ---------- AC1：金额带千分位且保留两位小数 ----------
const MONEY_SHAPE = /^-?\d{1,3}(,\d{3})*\.\d{2}$/;
const kpi = dump.kpi;
const amountTexts = kpi.amountRows.map((row) => row.amountText);
check(kpi.cards.length === 4, "指标卡 4 张（实际 " + kpi.cards.length + "）");
check(amountTexts.length >= 3, "页面里带金额标记的节点 >= 3（实际 " + amountTexts.length + "）");
check(
  amountTexts.every((text) => MONEY_SHAPE.test(text)),
  "所有金额文案都满足「千分位 + 两位小数」：" + amountTexts.slice(0, 4).join(" | "),
);
check(amountTexts.includes("1,234,567.89"), "指标卡出现 1,234,567.89（实际 " + amountTexts.join(" | ") + "）");
const kpiSigned = kpi.cards.find((card) => card.label === "签约额");
check(kpiSigned && kpiSigned.value === "1,234,567.89", "签约额卡片正文 1,234,567.89（实际 " + JSON.stringify(kpiSigned) + "）");
check(kpi.headAmount.includes("1,234,567.89"), "页头本季签约额同为 1,234,567.89（实际 " + kpi.headAmount + "）");

// ---------- AC1 漏斗 ----------
const funnel = dump.funnel;
check(funnel.stageCount === 6, "漏斗 6 段（实际 " + funnel.stageCount + "）");
check(funnel.rows.length === 6, "漏斗渲染出 6 行（实际 " + funnel.rows.length + "）");
check(funnel.rows[0].rate === "none", "首阶段无转化率，标记为 none（实际 " + funnel.rows[0].rate + "）");
check(funnel.rows[0].rateText === "—", "首阶段转化率显示破折号（实际 " + funnel.rows[0].rateText + "）");
const counts = funnel.rows.map((row) => Number(row.count));
check(
  counts.every((value, index) => index === 0 || counts[index - 1] > value),
  "六阶段数量严格递减：" + counts.join(" > "),
);
check(
  funnel.rows.slice(1).every((row) => /^\d+(\.\d)?%$/.test(row.rateText)),
  "第 2—6 段都给出转化率百分比：" + funnel.rows.slice(1).map((row) => row.rateText).join(","),
);
check(funnel.overallText.includes("%"), "标题处给出整体转化率（" + funnel.overallText + "）");
check(
  funnel.rows.every((row) => !row.countText.includes("NaN") && !row.rateText.includes("NaN")),
  "漏斗文字里没有 NaN",
);

// ---------- AC3：柱与目标线同一坐标轴 ----------
const monthly = dump.monthly;
check(monthly.present, "月度图存在");
check(monthly.bars.length === 12, "12 根柱子（实际 " + monthly.bars.length + "）");
check(monthly.targetLineCount === 1, "目标线只有一条（实际 " + monthly.targetLineCount + "）");
check(monthly.barsInsideSameSvg, "所有柱子都在同一个 svg 内");
check(monthly.targetInsideSameSvg, "目标线与柱子在同一个 svg 内");
check(monthly.targetY1 === monthly.targetY2, "目标线两端 y 相等（" + monthly.targetY1 + " / " + monthly.targetY2 + "）");

/** 用页面自己上报的绘图区高度、上内边距与 y 轴上限，复算同一个线性比例：值 → 像素 y。 */
const yOf = (value, max, height, padTop) => padTop + height - (value / (max > 0 ? max : 1)) * height;
const maxCents = monthly.maxCents;
const plotHeight = monthly.plotHeight;
const padTop = monthly.padTop;
check(NEAR(yOf(monthly.bars[0].cents, maxCents, plotHeight, padTop), Number(monthly.bars[0].y)), "首柱 y 由同一比例复算一致（" + yOf(monthly.bars[0].cents, maxCents, plotHeight, padTop).toFixed(2) + " vs " + monthly.bars[0].y + "）");
let mismatched = 0;
for (const bar of monthly.bars) {
  if (!NEAR(yOf(bar.cents, maxCents, plotHeight, padTop), Number(bar.y))) mismatched += 1;
}
check(mismatched === 0, "12 根柱的顶边 y 全部由同一个 y 比例复算一致（不一致 " + mismatched + " 根）");
check(
  NEAR(yOf(monthly.targetCents, maxCents, plotHeight, padTop), monthly.targetY1),
  "目标线 y 由同一个 y 比例复算一致（" + yOf(monthly.targetCents, maxCents, plotHeight, padTop).toFixed(2) + " vs " + monthly.targetY1 + "）",
);
check(monthly.targetY1 > 0, "目标线仍在可视区内（y=" + monthly.targetY1 + " > 0）");
const aboveTarget = monthly.bars.filter((bar) => Number(bar.cents) > monthly.targetCents);
const belowTarget = monthly.bars.filter((bar) => Number(bar.cents) < monthly.targetCents);
check(aboveTarget.length >= 1, "至少一根柱在目标线之上（" + aboveTarget.map((bar) => bar.month).join(",") + "）");
check(belowTarget.length >= 1, "至少一根柱在目标线之下（" + belowTarget.map((bar) => bar.month).slice(0, 3).join(",") + "）");
const zeroBar = monthly.bars.find((bar) => Number(bar.cents) === 0);
check(Boolean(zeroBar) && Number(zeroBar.height) === 0, "存在 0 金额月且柱高为 0（" + (zeroBar ? zeroBar.month : "none") + "）");

// ---------- 趋势 ----------
const trend = dump.trend;
check(trend.present, "趋势图存在");
check(trend.polylines.length >= 3, "折线至少 3 段（两条序列 + 断点切分，实际 " + trend.polylines.length + "）");
check(
  trend.polylines.every((line) => !String(line.points).includes("NaN")),
  "所有折线的 points 属性都不含 NaN",
);
check(trend.emptyNote.includes("该月无样本"), "图例旁写明该月无样本（" + trend.emptyNote + "）");
check(trend.dots.filter((dot) => dot.empty === "true").length >= 2, "无样本月份有断点标记（" + trend.dots.filter((dot) => dot.empty === "true").length + " 个）");
check(trend.legend.length >= 2, "两条线都有图例（" + trend.legend.join(" / ") + "）");

console.log("SHOTS=" + dump.shots.length + " FAILED=" + failed);
console.log(failed === 0 ? "VERIFY_SHOTS=PASS" : "VERIFY_SHOTS=FAIL");
process.exit(failed === 0 ? 0 : 1);
