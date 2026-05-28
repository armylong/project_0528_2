import { prisma } from '@/lib/prisma';
import { calculateQuote } from '@/lib/quote-calculator';
import { apiResponse, apiError, requireAuth, parseJsonBody } from '@/app/api/utils';

export async function POST(request: Request) {
  const { session, error } = await requireAuth();
  if (error) return error;

  const { body, error: parseError } = await parseJsonBody(request);
  if (parseError) return parseError;

  const { lines } = body;

  if (!lines || !Array.isArray(lines) || lines.length === 0) {
    return apiError('请提供产品明细', 400);
  }

  const productIds = lines.map((l: any) => l.productId);
  const products = await prisma.product.findMany({
    where: { id: { in: productIds } },
  });

  if (products.length !== productIds.length) {
    return apiError('部分产品不存在', 400);
  }

  const productMap = new Map(products.map((p) => [p.id, p]));

  const quoteLines = lines.map((l: any) => ({
    productId: l.productId,
    product: productMap.get(l.productId)!,
    quantity: l.quantity || 1,
    discountPercent: l.discountPercent || 0,
  }));

  const result = calculateQuote(quoteLines);

  return apiResponse(result);
}
