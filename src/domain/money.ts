const MAX_POSTGRES_INT = 2_147_483_647;

export type PricedLineItem = {
  unitPriceKobo: number;
  quantity: number;
};

export type OrderTotals = {
  subtotalKobo: number;
  deliveryFeeKobo: number;
  totalKobo: number;
};

export function formatNairaFromKobo(amountKobo: number): string {
  const sign = amountKobo < 0 ? "-" : "";
  const absoluteKobo = Math.abs(Math.trunc(amountKobo));
  const wholeNaira = Math.floor(absoluteKobo / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const fractionKobo = (absoluteKobo % 100).toString().padStart(2, "0");
  return `${sign}₦${wholeNaira}.${fractionKobo}`;
}

export function calculateOrderTotals(input: {
  items: PricedLineItem[];
  deliveryFeeKobo: number;
}): OrderTotals {
  if (
    !Number.isSafeInteger(input.deliveryFeeKobo) ||
    input.deliveryFeeKobo < 0 ||
    input.deliveryFeeKobo > MAX_POSTGRES_INT
  ) {
    throw new Error("Delivery fees must be a non-negative integer");
  }

  let subtotalKobo = 0;

  for (const item of input.items) {
    if (
      !Number.isSafeInteger(item.unitPriceKobo) ||
      item.unitPriceKobo <= 0 ||
      item.unitPriceKobo > MAX_POSTGRES_INT
    ) {
      throw new Error("Menu item prices must be positive");
    }

    if (!Number.isSafeInteger(item.quantity) || item.quantity <= 0) {
      throw new Error("Menu item quantities must be positive integers");
    }

    subtotalKobo += item.unitPriceKobo * item.quantity;
    if (
      !Number.isSafeInteger(subtotalKobo) ||
      subtotalKobo > MAX_POSTGRES_INT
    ) {
      throw new Error("Order total exceeds the supported amount");
    }
  }

  const totalKobo = subtotalKobo + input.deliveryFeeKobo;
  if (!Number.isSafeInteger(totalKobo) || totalKobo > MAX_POSTGRES_INT) {
    throw new Error("Order total exceeds the supported amount");
  }

  return { subtotalKobo, deliveryFeeKobo: input.deliveryFeeKobo, totalKobo };
}
