import { prisma } from '@/lib/prisma';
import { calculateQuote, generateQuoteNumber } from '@/lib/quote-calculator';
import { canTransition, getNextStatus } from '@/lib/quote-status-machine';
import { apiResponse, apiError, requireAuth, requireRole, parseJsonBody } from '@/app/api/utils';
import { QuoteStatus, UserRole } from '@prisma/client';

export async function GET(request: Request) {
  const { session, error } = await requireAuth();
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const status = searchParams.get('status') as QuoteStatus | null;

  let where: any = {};

  if (session.role === UserRole.SELLER) {
    where.sellerId = session.userId;
  }

  if (status && Object.values(QuoteStatus).includes(status)) {
    where.status = status;
  }

  const quotes = await prisma.quote.findMany({
    where,
    include: {
      seller: {
        select: { id: true, name: true, username: true },
      },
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
    orderBy: { createdAt: 'desc' },
  });

  return apiResponse({
    quotes: quotes.map((q) => ({
      id: q.id,
      quoteNumber: q.quoteNumber,
      status: q.status,
      totalAmount: Number(q.totalAmount),
      discountPercent: Number(q.discountPercent),
      discountAmount: Number(q.discountAmount),
      finalAmount: Number(q.finalAmount),
      grossMargin: Number(q.grossMargin),
      customerName: q.customerName,
      customerEmail: q.customerEmail,
      customerPhone: q.customerPhone,
      notes: q.notes,
      seller: q.seller,
      createdAt: q.createdAt,
      submittedAt: q.submittedAt,
      approvedAt: q.approvedAt,
      rejectedAt: q.rejectedAt,
      lines: q.lines.map((l) => ({
        id: l.id,
        productId: l.productId,
        productName: l.product.name,
        sku: l.product.sku,
        quantity: l.quantity,
        unitPrice: Number(l.unitPrice),
        discountPercent: Number(l.discountPercent),
        lineTotal: Number(l.lineTotal),
      })),
      approvals: q.approvals.map((a) => ({
        id: a.id,
        action: a.action,
        comments: a.comments,
        manager: a.manager,
        createdAt: a.createdAt,
      })),
      contract: q.contract ? {
        id: q.contract.id,
        contractNumber: q.contract.contractNumber,
        status: q.contract.status,
        createdAt: q.contract.createdAt,
      } : null,
    })),
  });
}

export async function POST(request: Request) {
  const { session, error } = await requireRole([UserRole.SELLER, UserRole.MANAGER]);
  if (error) return error;

  const { body, error: parseError } = await parseJsonBody(request);
  if (parseError) return parseError;

  const { customerName, customerEmail, customerPhone, notes, lines } = body;

  if (!customerName) {
    return apiError('客户名称不能为空', 400);
  }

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

  const calculation = calculateQuote(quoteLines);
  const quoteNumber = generateQuoteNumber();

  const quote = await prisma.$transaction(async (tx) => {
    const newQuote = await tx.quote.create({
      data: {
        quoteNumber,
        status: QuoteStatus.draft,
        totalAmount: calculation.totalAmount,
        discountPercent: calculation.discountPercent,
        discountAmount: calculation.discountAmount,
        finalAmount: calculation.finalAmount,
        grossMargin: calculation.grossMargin,
        customerName,
        customerEmail,
        customerPhone,
        notes,
        sellerId: session.userId,
      },
    });

    for (let i = 0; i < calculation.lines.length; i++) {
      const line = calculation.lines[i];
      await tx.quoteLine.create({
        data: {
          quoteId: newQuote.id,
          productId: line.productId,
          quantity: line.quantity,
          unitPrice: line.unitPrice,
          discountPercent: line.discountPercent,
          lineTotal: line.lineTotal,
          costPrice: line.costPrice,
          sortOrder: i,
        },
      });
    }

    return tx.quote.findUnique({
      where: { id: newQuote.id },
      include: {
        lines: { include: { product: true }, orderBy: { sortOrder: 'asc' } },
        seller: { select: { id: true, name: true, username: true } },
      },
    });
  });

  return apiResponse({
    quote: {
      id: quote!.id,
      quoteNumber: quote!.quoteNumber,
      status: quote!.status,
      totalAmount: Number(quote!.totalAmount),
      discountPercent: Number(quote!.discountPercent),
      discountAmount: Number(quote!.discountAmount),
      finalAmount: Number(quote!.finalAmount),
      grossMargin: Number(quote!.grossMargin),
      customerName: quote!.customerName,
      customerEmail: quote!.customerEmail,
      customerPhone: quote!.customerPhone,
      notes: quote!.notes,
      seller: quote!.seller,
      requiresApproval: calculation.requiresApproval,
      approvalThreshold: calculation.approvalThreshold,
      createdAt: quote!.createdAt,
      lines: quote!.lines.map((l) => ({
        id: l.id,
        productId: l.productId,
        productName: l.product.name,
        sku: l.product.sku,
        quantity: l.quantity,
        unitPrice: Number(l.unitPrice),
        discountPercent: Number(l.discountPercent),
        lineTotal: Number(l.lineTotal),
      })),
    },
  });
}
