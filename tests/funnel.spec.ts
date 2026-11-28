import { describe, expect, it } from "vitest";
import {
  FUNNEL_KEYS,
  FUNNEL_LABELS,
  buildFunnelRows,
  calcStageConversion,
  formatRate,
  overallConversion,
  widthPercentOf,
} from "../src/lib/funnel";
import type { FunnelKey } from "../src/lib/funnel";

const SAMPLE: Record<FunnelKey, number> = {
  lead: 500,
  contact: 320,
  visit: 186,
  talk: 92,
  sign: 38,
  settle: 31,
};

describe("漏斗六阶段", () => {
  it("阶段顺序固定为 线索登记 → 入驻完成 六段", () => {
    expect(FUNNEL_KEYS).toEqual(["lead", "contact", "visit", "talk", "sign", "settle"]);
    expect(FUNNEL_KEYS.map((key) => FUNNEL_LABELS[key])).toEqual([
      "线索登记",
      "初次联系",
      "到访接待",
      "商务洽谈",
      "签约成交",
      "入驻完成",
    ]);
  });

  it("转化率 = 本阶段 / 上一阶段，保留一位小数", () => {
    expect(calcStageConversion(320, 500)).toBe(64);
    expect(calcStageConversion(186, 320)).toBe(58.1);
    expect(calcStageConversion(38, 92)).toBe(41.3);
  });

  it("第一阶段没有上一阶段，返回 null 并渲染破折号", () => {
    expect(calcStageConversion(500, null)).toBeNull();
    expect(formatRate(null)).toBe("—");
  });

  it("分母为 0 时返回 null，不出现 NaN / Infinity / 0.00%", () => {
    const counts: Record<FunnelKey, number> = { lead: 0, contact: 0, visit: 0, talk: 0, sign: 0, settle: 0 };
    for (const row of buildFunnelRows(counts)) {
      expect(row.rate).toBeNull();
      expect(formatRate(row.rate)).toBe("—");
    }
    expect(Number.isNaN(calcStageConversion(10, 0) as number)).toBe(false);
    expect(calcStageConversion(10, 0)).toBeNull();
  });

  it("上一阶段为 0 而本阶段 > 0 时同样显示破折号（不做除法）", () => {
    const counts: Record<FunnelKey, number> = { lead: 0, contact: 12, visit: 0, talk: 0, sign: 0, settle: 0 };
    const rows = buildFunnelRows(counts);
    expect(rows[1].rate).toBeNull();
    expect(formatRate(rows[1].rate)).toBe("—");
  });

  it("buildFunnelRows 始终产出 6 行且数量与入参一致", () => {
    const rows = buildFunnelRows(SAMPLE);
    expect(rows).toHaveLength(6);
    expect(rows.map((row) => row.count)).toEqual([500, 320, 186, 92, 38, 31]);
    expect(rows.map((row) => row.label)).toEqual([
      "线索登记",
      "初次联系",
      "到访接待",
      "商务洽谈",
      "签约成交",
      "入驻完成",
    ]);
  });

  it("整体转化率 = 末阶段 / 首阶段", () => {
    expect(overallConversion(SAMPLE)).toBe(6.2);
    expect(overallConversion({ lead: 0, contact: 0, visit: 0, talk: 0, sign: 0, settle: 0 })).toBeNull();
  });

  it("条形宽度按首阶段归一，首条为满格且不超过 100", () => {
    expect(widthPercentOf(500, 500)).toBe(100);
    expect(widthPercentOf(250, 500)).toBe(50);
    expect(widthPercentOf(800, 500)).toBe(100);
    expect(widthPercentOf(10, 0)).toBe(0);
  });
});
