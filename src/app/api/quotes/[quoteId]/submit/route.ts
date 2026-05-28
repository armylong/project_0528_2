import { prisma } from '@/lib/prisma';
import { canTransition, getNextStatus } from '@/lib/quote-status-machine';
import { sendQuoteSubmittedNotification } from '@/lib/mock-providers';
import { apiResponse, apiError, requireRole, parseJsonBody } from '@/app/api/utils';
import { QuoteStatus, UserRole } from '@prisma/client';

export async function POST(
  request: Request,
  { params }: { params: { quoteId: string } }
) {
  const { session, error } = await requireRole([UserRole.SELLER, UserRole.MANAGER]);
  if (error) return error;

  const quote = await prisma.quote.findUnique({
    where: { id: params.quoteId },
    include: { seller: true },
  });

  if (!quote) {
    return apiError('报价不存在', 404);
  }

  if (session.role === UserRole.SELLER && quote.sellerId !== session.userId) {
    return apiError('无权操作此报价', 403);
  }

  if (!canTransition(quote.status, 'submit', session.role)) {
    return apiError(`无法提交状态为「${quote.status}」的报价`, 400);
  }

  const nextStatus = getNextStatus(quote.status, 'submit');
  if (!nextStatus) {
    return apiError('状态转换失败', 500);
  }

  const updatedQuote = await prisma.quote.update({
    where: { id: quote.id },
    data: {
      status: nextStatus,
      submittedAt: new Date(),
    },
  });

  const managers = await prisma.user.findMany({
    where: { role: UserRole.MANAGER },
  });

  const managerEmails = managers.map((m) => `${m.username}@example.com`);
  await sendQuoteSubmittedNotification(
    updatedQuote.quoteNumber,
    updatedQuote.customerName,
    Number(updatedQuote.discountPercent),
    Number(updatedQuote.finalAmount),
    managerEmails
  );

  return apiResponse({
    quote: {
      id: updatedQuote.id,
      quoteNumber: updatedQuote.quoteNumber,
      status: updatedQuote.status,
      submittedAt: updatedQuote.submittedAt,
    },
    message: '报价已提交审批',
  });
}
