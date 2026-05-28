import { prisma } from '@/lib/prisma';
import { canTransition, getNextStatus } from '@/lib/quote-status-machine';
import { sendQuoteApprovedNotification } from '@/lib/mock-providers';
import { apiResponse, apiError, requireRole, parseJsonBody } from '@/app/api/utils';
import { ApprovalAction, QuoteStatus, UserRole } from '@prisma/client';

export async function POST(
  request: Request,
  { params }: { params: { quoteId: string } }
) {
  const { session, error } = await requireRole([UserRole.MANAGER]);
  if (error) return error;

  const { body, error: parseError } = await parseJsonBody(request);
  if (parseError) return parseError;

  const { comments } = body;

  const quote = await prisma.quote.findUnique({
    where: { id: params.quoteId },
    include: { seller: true },
  });

  if (!quote) {
    return apiError('报价不存在', 404);
  }

  if (!canTransition(quote.status, 'approve', session.role)) {
    return apiError(`无法审批状态为「${quote.status}」的报价`, 400);
  }

  const nextStatus = getNextStatus(quote.status, 'approve');
  if (!nextStatus) {
    return apiError('状态转换失败', 500);
  }

  const result = await prisma.$transaction(async (tx) => {
    const updatedQuote = await tx.quote.update({
      where: { id: quote.id },
      data: {
        status: nextStatus,
        approvedAt: new Date(),
      },
    });

    const approvalRecord = await tx.approvalRecord.create({
      data: {
        quoteId: quote.id,
        managerId: session.userId,
        action: ApprovalAction.APPROVE,
        comments,
      },
    });

    return { updatedQuote, approvalRecord };
  });

  if (quote.seller) {
    await sendQuoteApprovedNotification(
      result.updatedQuote.quoteNumber,
      result.updatedQuote.customerName,
      `${quote.seller.username}@example.com`
    );
  }

  return apiResponse({
    quote: {
      id: result.updatedQuote.id,
      quoteNumber: result.updatedQuote.quoteNumber,
      status: result.updatedQuote.status,
      approvedAt: result.updatedQuote.approvedAt,
    },
    approval: {
      id: result.approvalRecord.id,
      action: result.approvalRecord.action,
      comments: result.approvalRecord.comments,
    },
    message: '报价已通过审批',
  });
}
