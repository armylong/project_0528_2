import { prisma } from '@/lib/prisma';
import { apiResponse, apiError, requireAuth } from '@/app/api/utils';
import { UserRole } from '@prisma/client';

export async function GET(
  request: Request,
  { params }: { params: { quoteId: string } }
) {
  const { session, error } = await requireAuth();
  if (error) return error;

  const quote = await prisma.quote.findUnique({
    where: { id: params.quoteId },
    include: {
      seller: { select: { id: true, name: true, username: true } },
      lines: {
        include: { product: true },
        orderBy: { sortOrder: 'asc' },
      },
      approvals: {
        include: { manager: { select: { id: true, name: true } } },
        orderBy: { createdAt: 'desc' },
      },
      contract: true,
    },
  });

  if (!quote) {
    return apiError('报价不存在', 404);
  }

  if (session.role === UserRole.SELLER && quote.sellerId !== session.userId) {
    return apiError('无权访问此报价', 403);
  }

  return apiResponse({
    quote: {
      id: quote.id,
      quoteNumber: quote.quoteNumber,
      status: quote.status,
      totalAmount: Number(quote.totalAmount),
      discountPercent: Number(quote.discountPercent),
      discountAmount: Number(quote.discountAmount),
      finalAmount: Number(quote.finalAmount),
      grossMargin: Number(quote.grossMargin),
      customerName: quote.customerName,
      customerEmail: quote.customerEmail,
      customerPhone: quote.customerPhone,
      notes: quote.notes,
      seller: quote.seller,
      createdAt: quote.createdAt,
      submittedAt: quote.submittedAt,
      approvedAt: quote.approvedAt,
      rejectedAt: quote.rejectedAt,
      lines: quote.lines.map((l) => ({
        id: l.id,
        productId: l.productId,
        productName: l.product.name,
        sku: l.product.sku,
        quantity: l.quantity,
        unitPrice: Number(l.unitPrice),
        discountPercent: Number(l.discountPercent),
        lineTotal: Number(l.lineTotal),
        costPrice: Number(l.costPrice),
      })),
      approvals: quote.approvals.map((a) => ({
        id: a.id,
        action: a.action,
        comments: a.comments,
        manager: a.manager,
        createdAt: a.createdAt,
      })),
      contract: quote.contract ? {
        id: quote.contract.id,
        contractNumber: quote.contract.contractNumber,
        status: quote.contract.status,
        createdAt: quote.contract.createdAt,
      } : null,
    },
  });
}
