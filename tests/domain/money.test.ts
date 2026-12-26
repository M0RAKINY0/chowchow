import { describe, expect, it } from "vitest";
import {
  calculateOrderTotals,
  formatNairaFromKobo,
} from "../../src/domain/money.js";

describe("calculateOrderTotals", () => {
  it("calculates integer-kobo subtotal, delivery fee, and total", () => {
    expect(
      calculateOrderTotals({
        items: [
          { unitPriceKobo: 250_000, quantity: 2 },
          { unitPriceKobo: 175_000, quantity: 1 },
        ],
        deliveryFeeKobo: 100_000,
      }),
    ).toEqual({
      subtotalKobo: 675_000,
      deliveryFeeKobo: 100_000,
      totalKobo: 775_000,
    });
  });

  it("rejects non-positive prices and quantities", () => {
    expect(() =>
      calculateOrderTotals({
        items: [{ unitPriceKobo: 0, quantity: 1 }],
        deliveryFeeKobo: 100_000,
      }),
    ).toThrowError("Menu item prices must be positive");
  });

  it("rejects totals exceeding 32-bit Postgres integer bounds", () => {
    expect(() =>
      calculateOrderTotals({
        items: [{ unitPriceKobo: 1_500_000_000, quantity: 2 }],
        deliveryFeeKobo: 0,
      }),
    ).toThrowError("Order total exceeds the supported amount");
  });

  it("formats kobo amounts as Naira strings", () => {
    expect(formatNairaFromKobo(250_000)).toBe("₦2,500.00");
    expect(formatNairaFromKobo(50)).toBe("₦0.50");
  });
});
