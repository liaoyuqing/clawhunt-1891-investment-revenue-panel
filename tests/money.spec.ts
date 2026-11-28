import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { formatCents, groupThousands } from "../src/lib/money";

const SOURCE = readFileSync(path.resolve("src/lib/money.ts"), "utf8");

describe("formatCents：整数分转带千分位的元", () => {
  it("0 分输出 0.00", () => {
    expect(formatCents(0)).toBe("0.00");
  });

  it("1 分输出 0.01（补足两位小数）", () => {
    expect(formatCents(1)).toBe("0.01");
  });

  it("99 分输出 0.99", () => {
    expect(formatCents(99)).toBe("0.99");
  });

  it("100 分输出 1.00", () => {
    expect(formatCents(100)).toBe("1.00");
  });

  it("999 分输出 9.99", () => {
    expect(formatCents(999)).toBe("9.99");
  });

  it("123456789 分输出 1,234,567.89（验收标准点名的用例）", () => {
    expect(formatCents(123456789)).toBe("1,234,567.89");
  });

  it("100000000 分输出 1,000,000.00", () => {
    expect(formatCents(100000000)).toBe("1,000,000.00");
  });

  it("-123456789 分输出 -1,234,567.89（负号在千分位之外）", () => {
    expect(formatCents(-123456789)).toBe("-1,234,567.89");
  });

  it("1234567890000 分输出 12,345,678,900.00（跨亿级仍三位一段）", () => {
    expect(formatCents(1234567890000)).toBe("12,345,678,900.00");
  });

  it("Number.MAX_SAFE_INTEGER 分输出 90,071,992,547,409.91（大数不丢精度）", () => {
    expect(formatCents(Number.MAX_SAFE_INTEGER)).toBe("90,071,992,547,409.91");
  });

  it("-1 分输出 -0.01（小额负数不丢负号与分位）", () => {
    expect(formatCents(-1)).toBe("-0.01");
  });

  it("小数入参按「分」截断取整，不产生第三位小数", () => {
    expect(formatCents(1234.9)).toBe("12.34");
  });

  it("输出永远满足「千分位 + 两位小数」的形状", () => {
    for (const value of [7, 250, 100000, 999999999, -88888888]) {
      expect(formatCents(value)).toMatch(/^-?\d{1,3}(,\d{3})*\.\d{2}$/);
    }
  });
});

describe("groupThousands：纯字符串三位一段", () => {
  it("三位以内原样返回", () => {
    expect(groupThousands("7")).toBe("7");
    expect(groupThousands("123")).toBe("123");
  });

  it("四位在第一位后插分隔符", () => {
    expect(groupThousands("1234")).toBe("1,234");
  });

  it("七位分成三段", () => {
    expect(groupThousands("1234567")).toBe("1,234,567");
  });

  it("十四位分成五段（MAX_SAFE_INTEGER 的元部分）", () => {
    expect(groupThousands("90071992547409")).toBe("90,071,992,547,409");
  });
});

describe("反向断言：实现里不许出现浮点路径与本地化格式化", () => {
  it("源码不含 toFixed", () => {
    expect(SOURCE.includes("toFixed")).toBe(false);
  });

  it("源码不含 toLocaleString", () => {
    expect(SOURCE.includes("toLocaleString")).toBe(false);
  });

  it("源码不含 / 100 形式的浮点除法", () => {
    expect(SOURCE.includes("/ 100")).toBe(false);
    expect(SOURCE.includes("/100")).toBe(false);
  });
});
