import { prisma } from '@/lib/prisma';
import { canTransition, getNextStatus } from '@/lib/quote-status-machine';
import { sendQuoteRejectedNotification } from '@/lib/mock-providers';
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

  if (!comments) {
    return apiError('请填写驳回原因', 400);
  }

  const quote = await prisma.quote.findUnique({
    where: { id: params.quoteId },
    include: { seller: true },
  });

  if (!quote) {
    return apiError('报价不存在', 404);
  }

  if (!canTransition(quote.status, 'reject', session.role)) {
    return apiError(`无法驳回状态为「${quote.status}」的报价`, 400);
  }

  const nextStatus = getNextStatus(quote.status, 'reject');
  if (!nextStatus) {
    return apiError('状态转换失败', 500);
  }

  const result = await prisma.$transaction(async (tx) => {
    const updatedQuote = await tx.quote.update({
      where: { id: quote.id },
      data: {
        status: nextStatus,
        rejectedAt: new Date(),
      },
    });

    const approvalRecord = await tx.approvalRecord.create({
      data: {
        quoteId: quote.id,
        managerId: session.userId,
        action: ApprovalAction.REJECT,
        comments,
      },
    });

    return { updatedQuote, approvalRecord };
  });

  if (quote.seller) {
    await sendQuoteRejectedNotification(
      result.updatedQuote.quoteNumber,
      result.updatedQuote.customerName,
      comments,
      `${quote.seller.username}@example.com`
    );
  }

  return apiResponse({
    quote: {
      id: result.updatedQuote.id,
      quoteNumber: result.updatedQuote.quoteNumber,
      status: result.updatedQuote.status,
      rejectedAt: result.updatedQuote.rejectedAt,
    },
    approval: {
      id: result.approvalRecord.id,
      action: result.approvalRecord.action,
      comments: result.approvalRecord.comments,
    },
    message: '报价已驳回',
  });
}
