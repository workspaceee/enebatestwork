import { describe, expect, it } from "vitest";
import { formatMoney, imageSet } from "./format";
import { cartReducer, sanitizeCart, worksIn } from "./logic";

const regions = [
  { code: "GLOBAL", label: "Global", countries: ["*"] },
  { code: "EUROPE", label: "Europe", countries: ["GB", "DE", "PL"] },
  { code: "UNITED_STATES", label: "United States", countries: ["US"] },
];

describe("formatMoney", () => {
  it("formats minor units per currency", () => {
    expect(formatMoney({ amount_minor: 2649, currency: "EUR" })).toContain("26.49");
    expect(formatMoney({ amount_minor: 2649, currency: "USD" })).toBe("$26.49");
    expect(formatMoney({ amount_minor: 100000, currency: "GBP" })).toBe("£1,000.00");
    expect(formatMoney({ amount_minor: 119500, currency: "UAH" })).toMatch(/1\s?195,00/);
    expect(formatMoney(null)).toBe("—");
  });
  it("builds srcset only for raster covers", () => {
    expect(imageSet("/media/covers/x-600.webp")).toBe("/media/covers/x-300.webp 300w, /media/covers/x-600.webp 600w");
    expect(imageSet("/media/covers/card.svg")).toBeUndefined();
  });
});

describe("worksIn", () => {
  it("global works everywhere, regional only in listed countries", () => {
    expect(worksIn("GLOBAL", "UA", regions)).toBe(true);
    expect(worksIn("EUROPE", "DE", regions)).toBe(true);
    expect(worksIn("EUROPE", "UA", regions)).toBe(false);
    expect(worksIn("UNITED_STATES", "CA", regions)).toBe(false);
    expect(worksIn("MARS", "US", regions)).toBe(false);
  });
});

describe("cartReducer", () => {
  it("adds, merges, caps quantity and removes", () => {
    let s = cartReducer([], { type: "add", offer_id: 1 });
    s = cartReducer(s, { type: "add", offer_id: 1, quantity: 9 });
    expect(s).toEqual([{ offer_id: 1, quantity: 5 }]);
    s = cartReducer(s, { type: "add", offer_id: 2 });
    s = cartReducer(s, { type: "set", offer_id: 1, quantity: 0 });
    expect(s).toEqual([{ offer_id: 2, quantity: 1 }]);
    expect(cartReducer(s, { type: "clear" })).toEqual([]);
  });
  it("drops tampered localStorage entries (no prices kept)", () => {
    expect(sanitizeCart([{ offer_id: 3, quantity: 2, price: 1 }, { offer_id: "x", quantity: 1 }, null, { offer_id: 4, quantity: 99 }])).toEqual([{ offer_id: 3, quantity: 2 }, { offer_id: 4, quantity: 5 }]);
    expect(sanitizeCart("junk")).toEqual([]);
  });
});
