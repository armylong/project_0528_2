import { prisma } from '@/lib/prisma';
import { canTransition } from '@/lib/quote-status-machine';
import { getOrCreateContract } from '@/lib/contract-generator';
import { apiResponse, apiError, requireRole, parseJsonBody } from '@/app/api/utils';
import { QuoteStatus, UserRole } from '@prisma/client';

export async function POST(request: Request) {
  const { session, error } = await requireRole([UserRole.SELLER, UserRole.MANAGER]);
  if (error) return error;

  const { body, error: parseError } = await parseJsonBody(request);
  if (parseError) return parseError;

  const { quoteId } = body;

  if (!quoteId) {
    return apiError('请提供报价 ID', 400);
  }

  const quote = await prisma.quote.findUnique({
    where: { id: quoteId },
    include: { seller: true },
  });

  if (!quote) {
    return apiError('报价不存在', 404);
  }

  if (session.role === UserRole.SELLER && quote.sellerId !== session.userId) {
    return apiError('无权操作此报价', 403);
  }

  if (quote.status === QuoteStatus.contracted) {
    const existingContract = await prisma.contract.findUnique({
      where: { quoteId },
    });
    if (existingContract) {
      return apiResponse({
        contract: {
          id: existingContract.id,
          contractNumber: existingContract.contractNumber,
          status: existingContract.status,
          customerName: existingContract.customerName,
          totalAmount: Number(existingContract.totalAmount),
          discountPercent: Number(existingContract.discountPercent),
          finalAmount: Number(existingContract.finalAmount),
          previewText: existingContract.previewText,
          createdAt: existingContract.createdAt,
        },
        isNew: false,
        message: '合同已存在，返回已有合同编号',
      });
    }
  }

  if (quote.status !== QuoteStatus.approved && quote.status !== QuoteStatus.contracted) {
    return apiError('只有已通过审批的报价才能转合同', 400);
  }

  if (quote.status === QuoteStatus.approved && !canTransition(quote.status, 'contract', session.role)) {
    return apiError('无权将此报价转为合同', 403);
  }

  const result = await getOrCreateContract(quoteId, session.userId);

  const contract = await prisma.contract.findUnique({
    where: { id: result.contractId },
    include: {
      createdBy: { select: { id: true, name: true, username: true } },
      quote: {
        select: {
          id: true,
          quoteNumber: true,
          lines: {
            include: { product: true },
            orderBy: { sortOrder: 'asc' },
          },
        },
      },
    },
  });

  if (!contract) {
    return apiError('合同创建失败', 500);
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
      quote: contract.quote ? {
        id: contract.quote.id,
        quoteNumber: contract.quote.quoteNumber,
        lines: contract.quote.lines.map((l) => ({
          id: l.id,
          productName: l.product.name,
          sku: l.product.sku,
          quantity: l.quantity,
          unitPrice: Number(l.unitPrice),
          discountPercent: Number(l.discountPercent),
          lineTotal: Number(l.lineTotal),
        })),
      } : null,
    },
    isNew: result.isNew,
    message: result.isNew ? '合同已创建' : '合同已存在，返回已有合同',
  });
}
