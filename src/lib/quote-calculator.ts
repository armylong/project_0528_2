import { Product } from '@prisma/client';

export interface QuoteLineInput {
  productId: string;
  product: Product;
  quantity: number;
  discountPercent: number;
}

export interface QuoteCalculationResult {
  lines: {
    productId: string;
    productName: string;
    sku: string;
    quantity: number;
    unitPrice: number;
    costPrice: number;
    discountPercent: number;
    lineTotal: number;
    lineDiscountAmount: number;
  }[];
  totalAmount: number;
  discountPercent: number;
  discountAmount: number;
  finalAmount: number;
  totalCost: number;
  grossMargin: number;
  requiresApproval: boolean;
  approvalThreshold: number;
}

const APPROVAL_THRESHOLD = 5;

export function calculateQuote(
  lines: QuoteLineInput[]
): QuoteCalculationResult {
  let totalAmount = 0;
  let totalCost = 0;
  let maxDiscount = 0;
  let requiresApproval = false;

  const calculatedLines = lines.map((line) => {
    const unitPrice = Number(line.product.unitPrice);
    const costPrice = Number(line.product.costPrice);
    const quantity = line.quantity;
    const discountPercent = line.discountPercent;

    const lineTotalBeforeDiscount = unitPrice * quantity;
    const lineDiscountAmount = lineTotalBeforeDiscount * (discountPercent / 100);
    const lineTotal = lineTotalBeforeDiscount - lineDiscountAmount;

    totalAmount += lineTotalBeforeDiscount;
    totalCost += costPrice * quantity;

    if (discountPercent > maxDiscount) {
      maxDiscount = discountPercent;
    }

    if (discountPercent > APPROVAL_THRESHOLD) {
      requiresApproval = true;
    }

    return {
      productId: line.productId,
      productName: line.product.name,
      sku: line.product.sku,
      quantity,
      unitPrice,
      costPrice,
      discountPercent,
      lineTotal,
      lineDiscountAmount,
    };
  });

  const discountAmount = totalAmount * (maxDiscount / 100);
  const finalAmount = totalAmount - discountAmount;
  const grossMargin =
    totalCost > 0 ? ((finalAmount - totalCost) / finalAmount) * 100 : 0;

  return {
    lines: calculatedLines,
    totalAmount,
    discountPercent: maxDiscount,
    discountAmount,
    finalAmount,
    totalCost,
    grossMargin,
    requiresApproval,
    approvalThreshold: APPROVAL_THRESHOLD,
  };
}

export function generateQuoteNumber(): string {
  const year = new Date().getFullYear();
  const month = String(new Date().getMonth() + 1).padStart(2, '0');
  const random = Math.floor(Math.random() * 10000)
    .toString()
    .padStart(4, '0');
  return `QT-${year}${month}-${random}`;
}

export function formatCurrency(amount: number): string {
  return amount.toLocaleString('zh-CN', {
    style: 'currency',
    currency: 'CNY',
    minimumFractionDigits: 2,
  });
}
