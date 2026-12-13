type FinancePayment = {
  id: string;
  orderId: string;
  status: 'PAID' | 'REFUNDED' | 'PENDING' | 'FAILED' | 'CANCELED' | 'EXPIRED';
  amountCents: number;
  providerFeeCents: number | null;
  paidAt: Date | null;
  refundedAt: Date | null;
  updatedAt: Date;
  order: {
    id: string;
    status: string;
    subtotalCents: number;
    discountCents: number;
    shippingCents: number | null;
    items: Array<{
      productId: string | null;
      productNameSnapshot: string;
      collectionNameSnapshot: string | null;
      collectionSlugSnapshot: string | null;
      unitPriceCents: number;
      unitCostSnapshotCents: number | null;
      quantity: number;
      lineTotalCents: number;
    }>;
  };
};

type FinanceExpense = { amountCents: number };

type RankingRow = {
  name: string;
  slug?: string | null;
  unitsSold: number;
  revenueCents: number;
  costCents: number;
  unknownCostLines: number;
};

function upsertRanking(map: Map<string, RankingRow>, key: string, name: string, slug: string | null, item: FinancePayment['order']['items'][number], revenue: number) {
  const row = map.get(key) ?? { name, slug, unitsSold: 0, revenueCents: 0, costCents: 0, unknownCostLines: 0 };
  row.unitsSold += item.quantity;
  row.revenueCents += revenue;
  if (item.unitCostSnapshotCents == null) row.unknownCostLines += 1;
  else row.costCents += item.unitCostSnapshotCents * item.quantity;
  map.set(key, row);
}

function ranked(map: Map<string, RankingRow>) {
  return [...map.values()]
    .sort((a, b) => b.unitsSold - a.unitsSold || b.revenueCents - a.revenueCents)
    .map((row) => {
      const grossProfitCents = row.unknownCostLines ? null : row.revenueCents - row.costCents;
      return {
        ...row,
        costCents: row.unknownCostLines ? null : row.costCents,
        grossProfitCents,
        marginPercent: grossProfitCents == null || row.revenueCents === 0
          ? null
          : Number(((grossProfitCents / row.revenueCents) * 100).toFixed(2)),
      };
    });
}

function allocateDiscountCents(items: FinancePayment['order']['items'], discountCents: number) {
  const lineGross = items.reduce((total, item) => total + item.lineTotalCents, 0);
  if (lineGross <= 0 || discountCents <= 0) return items.map(() => 0);
  const discount = Math.min(discountCents, lineGross);
  const grossBigInt = BigInt(lineGross);
  const discountBigInt = BigInt(discount);
  const shares = items.map((item, index) => {
    const numerator = discountBigInt * BigInt(item.lineTotalCents);
    return {
      index,
      cents: Number(numerator / grossBigInt),
      remainder: numerator % grossBigInt,
    };
  });
  let undistributed = discount - shares.reduce((total, share) => total + share.cents, 0);
  for (const share of [...shares].sort((a, b) =>
    a.remainder === b.remainder ? a.index - b.index : a.remainder > b.remainder ? -1 : 1,
  )) {
    if (undistributed <= 0) break;
    share.cents++;
    undistributed--;
  }
  return shares.sort((a, b) => a.index - b.index).map((share) => share.cents);
}

export function aggregateFinance(
  payments: FinancePayment[],
  expenses: FinanceExpense[],
  period?: { from: Date; to: Date },
) {
  // Only one terminal payment contributes per order, preventing retry attempts from
  // multiplying the order in sales totals. Query order is newest first.
  const terminalByOrder = new Map<string, FinancePayment>();
  for (const payment of payments) {
    if (!terminalByOrder.has(payment.orderId)) terminalByOrder.set(payment.orderId, payment);
  }
  const terminal = [...terminalByOrder.values()];
  const inPeriod = (date: Date | null) =>
    !!date && (!period || (date >= period.from && date < period.to));
  // Payment rows are mutable current-state records. Use their event timestamps
  // independently so a later refund cannot erase the original receipt date.
  const received = terminal.filter(
    (payment) =>
      (payment.status === 'PAID' || payment.status === 'REFUNDED') &&
      inPeriod(payment.paidAt),
  );
  // A canceled order with an unreversed PAID payment is not sales revenue.
  // Keep the real receipt visible separately. A REFUNDED payment still retains
  // its original receipt event even when the order's current status is CANCELED.
  const canceledPaid = received.filter(
    (payment) => payment.status === 'PAID' && payment.order.status === 'CANCELED',
  );
  const paid = received.filter(
    (payment) => payment.status === 'REFUNDED' || payment.order.status !== 'CANCELED',
  );
  const refunded = terminal.filter((payment) => payment.status === 'REFUNDED' && inPeriod(payment.refundedAt));
  // Refunds persisted without a timestamp cannot be placed in a period. They
  // are never backdated; the receipt period is flagged as unreconciled instead
  // so profit is not reported as final for an order that was later reversed.
  const unreconciledRefunds = terminal.filter(
    (payment) => payment.status === 'REFUNDED' && payment.refundedAt == null && inPeriod(payment.paidAt),
  );
  const products = new Map<string, RankingRow>();
  const collections = new Map<string, RankingRow>();

  let productSalesGrossCents = 0;
  let shippingCollectedCents = 0;
  let discountsCents = 0;
  const collectedCents = received.reduce((total, payment) => total + payment.amountCents, 0);
  const canceledCollectedCents = canceledPaid.reduce(
    (total, payment) => total + payment.amountCents,
    0,
  );
  let knownCostOfGoodsCents = 0;
  let unknownCostLines = 0;
  let unitsSold = 0;
  let productRevenueNetCents = 0;
  const daily = new Map<string, { date: string; revenueCents: number; orders: number }>();
  for (const payment of paid) {
    const { order } = payment;
    productSalesGrossCents += order.subtotalCents;
    shippingCollectedCents += order.shippingCents ?? 0;
    discountsCents += order.discountCents;
    const date = new Date(payment.paidAt!).toISOString().slice(0, 10);
    const day = daily.get(date) ?? { date, revenueCents: 0, orders: 0 };
    day.revenueCents += payment.amountCents;
    day.orders++;
    daily.set(date, day);
    const discountShares = allocateDiscountCents(order.items, order.discountCents);
    for (const [index, item] of order.items.entries()) {
      const discountShare = discountShares[index] ?? 0;
      const lineRevenue = Math.max(0, item.lineTotalCents - discountShare);
      productRevenueNetCents += lineRevenue;
      unitsSold += item.quantity;
      if (item.unitCostSnapshotCents == null) unknownCostLines++;
      else knownCostOfGoodsCents += item.unitCostSnapshotCents * item.quantity;
      upsertRanking(products, item.productId || item.productNameSnapshot, item.productNameSnapshot, null, item, lineRevenue);
      const collectionName = item.collectionNameSnapshot || 'Coleção histórica não registrada';
      const collectionSlug = item.collectionSlugSnapshot;
      upsertRanking(collections, collectionSlug || collectionName, collectionName, collectionSlug, item, lineRevenue);
    }
  }

  const grossBillingCents = productSalesGrossCents + shippingCollectedCents;
  const recordedExpensesCents = expenses.reduce((total, expense) => total + expense.amountCents, 0);
  const recordedProviderFeesCents = received.reduce((total, payment) => total + (payment.providerFeeCents ?? 0), 0);
  const unknownFeePayments = received.filter((payment) => payment.providerFeeCents == null).length;
  // Refunds are reported separately. Without return/restock and refunded-line
  // allocation data, neither gross nor net profit is safely attributable.
  const grossProfitCents =
    unknownCostLines || refunded.length > 0 || unreconciledRefunds.length > 0
      ? null
      : productRevenueNetCents - knownCostOfGoodsCents;
  const netProfitCents = grossProfitCents == null || unknownFeePayments
    ? null
    : grossProfitCents - recordedProviderFeesCents - recordedExpensesCents;
  // Merchandise revenue excludes collected shipping; its fulfillment cost is not
  // silently assumed and must be entered as an explicit expense if known.
  const revenueNetOfDiscountsCents = productRevenueNetCents;

  return {
    summary: {
      grossBillingCents,
      paidOrderCount: paid.length,
      canceledPaidOrderCount: canceledPaid.length,
      canceledCollectedCents,
      receivedOrderCount: received.length,
      refundedOrderCount: refunded.length,
      refundedCents: refunded.reduce((total, payment) => total + payment.amountCents, 0),
      unreconciledRefundCount: unreconciledRefunds.length,
      unitsSold,
      productSalesGrossCents,
      shippingCollectedCents,
      discountsCents,
      revenueNetOfDiscountsCents,
      collectedCents,
      productRevenueNetCents,
      knownCostOfGoodsCents,
      unknownCostLines,
      costCoverageComplete: unknownCostLines === 0,
      grossProfitCents,
      recordedProviderFeesCents,
      unknownFeePayments,
      feeCoverageComplete: unknownFeePayments === 0,
      recordedExpensesCents,
      netProfitCents,
      marginPercent: netProfitCents == null || revenueNetOfDiscountsCents === 0
        ? null
        : Number(((netProfitCents / revenueNetOfDiscountsCents) * 100).toFixed(2)),
    },
    products: ranked(products),
    collections: ranked(collections),
    revenueByDay: [...daily.values()].sort((a, b) => a.date.localeCompare(b.date)),
  };
}
