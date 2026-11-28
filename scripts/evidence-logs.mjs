/**
 * 把截图时刻的真实 DOM 证据落成 docs/checks/ac1-money.log / ac1-funnel.log / ac3-axis.log / trend.log，
 * 数值全部取自 shots/dom-evidence.json，不手写任何数字。
 * 用法：node scripts/evidence-logs.mjs（在 npm run shots 之后跑）
 */
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";

const dump = JSON.parse(await readFile(path.resolve("shots", "dom-evidence.json"), "utf8"));
const outDir = path.resolve("docs", "checks");
await mkdir(outDir, { recursive: true });

const bytesOf = async (relative) => {
  try {
    const info = await stat(path.resolve(relative));
    return String(info.size);
  } catch {
    return "missing";
  }
};
const line = (key, value) => key.padEnd(22, " ") + "= " + value;
const header = (title) =>
  [
    "# " + title,
    "# 生成方式：npm run shots → node scripts/evidence-logs.mjs",
    "# 数据来源：shots/dom-evidence.json（Playwright 在截图同一时刻从真实 DOM 读取）",
    "# 视口：" + dump.viewport.width + "x" + dump.viewport.height + "，deviceScaleFactor=" + dump.deviceScaleFactor,
    "",
  ].join("\n");

// ---------- AC1：金额格式化 ----------
{
  const rows = [];
  for (const card of dump.kpi.cards) {
    rows.push(
      "card=" + card.label + " raw=" + (card.raw || "-") + " shown=" + card.value + " 单位=" + card.unit,
    );
  }
  for (const item of dump.kpi.amountRows) {
    if (item.testid.startsWith("monthly-bar-")) continue;
    if (item.testid === "monthly-target-line") continue;
    rows.push("amount node=" + (item.testid || "panel-head") + " raw=" + (item.rawCents || "-") + " shown=" + item.amountText);
  }
  const body = header("AC1 金额格式化：整数分 → 带千分位的元（两位小数）") + rows.join("\n") + "\n";
  await writeFile(path.join(outDir, "ac1-money.log"), body, "utf8");
  console.log("WROTE docs/checks/ac1-money.log rows=" + rows.length);
}

// ---------- AC1：漏斗六阶段 ----------
{
  const rows = dump.funnel.rows.map((row) =>
    "stage=" + row.stage + " label=" + row.label + " count=" + row.count + " rate=" + row.rateText + " width=" + row.widthPct + "%",
  );
  const body =
    header("AC1 招商漏斗六阶段：数量与转化率") +
    "overall=" + dump.funnel.overallText + "\n" +
    "stage_count=" + dump.funnel.stageCount + "\n" +
    rows.join("\n") +
    "\n";
  await writeFile(path.join(outDir, "ac1-funnel.log"), body, "utf8");
  console.log("WROTE docs/checks/ac1-funnel.log rows=" + rows.length);
}

// ---------- AC3：柱与目标线同一坐标轴 ----------
{
  const yOf = (value, max, height, padTop) => padTop + height - (value / (max > 0 ? max : 1)) * height;
  const m = dump.monthly;
  const rows = m.bars.map((bar) =>
    "bar=" + bar.month + " cents=" + bar.cents + " y=" + Number(bar.y).toFixed(2) + " y_from_same_scale=" + yOf(bar.cents, m.maxCents, m.plotHeight, m.padTop).toFixed(2),
  );
  const body =
    header("AC3 月度签约额柱与目标线：同一坐标系") +
    line("bars", m.bars.length) + "\n" +
    line("plot_height", m.plotHeight) + "\n" +
    line("pad_top", m.padTop) + "\n" +
    line("max_cents", m.maxCents) + "\n" +
    line("target_cents", m.targetCents) + "\n" +
    line("target_text", m.targetText) + "\n" +
    line("target_y", m.targetY1.toFixed(2)) + "\n" +
    line("target_y_from_same_scale", yOf(m.targetCents, m.maxCents, m.plotHeight, m.padTop).toFixed(2)) + "\n" +
    line("target_line_count", m.targetLineCount) + "\n" +
    line("same_svg", m.barsInsideSameSvg && m.targetInsideSameSvg) + "\n" +
    line("zoom_file", "docs/screenshots/ac3-monthly-target-zoom.png") + "\n" +
    line("zoom_bytes", await bytesOf("docs/screenshots/ac3-monthly-target-zoom.png")) + "\n\n" +
    rows.join("\n") +
    "\n";
  await writeFile(path.join(outDir, "ac3-axis.log"), body, "utf8");
  console.log("WROTE docs/checks/ac3-axis.log rows=" + rows.length);
}

// ---------- 趋势 ----------
{
  const t = dump.trend;
  const rows = t.polylines.map((line) =>
    "polyline=" + line.testid + " points_count=" + line.pointCount + " points=" + line.points,
  );
  const emptyDots = [...new Set(t.dots.filter((dot) => dot.empty === "true").map((dot) => dot.month))].sort();
  const body =
    header("转化率月度趋势：两条折线，无样本月份断点") +
    line("month_count", t.monthCount) + "\n" +
    line("polyline_count", t.polylines.length) + "\n" +
    line("empty_note", t.emptyNote) + "\n" +
    line("empty_months", emptyDots.join(",")) + "\n" +
    line("legend", t.legend.join(" / ")) + "\n\n" +
    rows.join("\n") +
    "\n";
  await writeFile(path.join(outDir, "trend.log"), body, "utf8");
  console.log("WROTE docs/checks/trend.log rows=" + rows.length);
}
