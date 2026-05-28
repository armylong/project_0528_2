import { prisma } from '@/lib/prisma';
import { apiResponse, apiError, requireAuth } from '@/app/api/utils';
import { UserRole } from '@prisma/client';

export async function GET(
  request: Request,
  { params }: { params: { contractId: string } }
) {
  const { session, error } = await requireAuth();
  if (error) return error;

  const contract = await prisma.contract.findUnique({
    where: { id: params.contractId },
    include: {
      createdBy: { select: { id: true, name: true, username: true } },
      quote: {
        include: {
          seller: { select: { id: true, name: true, username: true } },
          lines: {
            include: { product: true },
            orderBy: { sortOrder: 'asc' },
          },
        },
      },
    },
  });

  if (!contract) {
    return apiError('合同不存在', 404);
  }

  if (
    session.role === UserRole.SELLER &&
    contract.quote?.sellerId !== session.userId
  ) {
    return apiError('无权访问此合同', 403);
  }

  return apiResponse({
    contract: {
      id: contract.id,
      contractNumber: contract.contractNumber,
      status: contract.status,
      customerName: contract.customerName,
      totalAmount: Number(contract.totalAmount),
      discountPercent: Number(contract.discountPercent),
      finalAmount: Number(contract.finalAmount),
      previewText: contract.previewText,
      createdBy: contract.createdBy,
      createdAt: contract.createdAt,
      updatedAt: contract.updatedAt,
      quote: contract.quote ? {
        id: contract.quote.id,
        quoteNumber: contract.quote.quoteNumber,
        status: contract.quote.status,
        customerName: contract.quote.customerName,
        seller: contract.quote.seller,
        lines: contract.quote.lines.map((l) => ({
          id: l.id,
          productId: l.productId,
          productName: l.product.name,
          sku: l.product.sku,
          quantity: l.quantity,
          unitPrice: Number(l.unitPrice),
          discountPercent: Number(l.discountPercent),
          lineTotal: Number(l.lineTotal),
        })),
      } : null,
    },
  });
}
