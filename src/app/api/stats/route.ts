import { prisma } from '@/lib/prisma';
import { apiResponse, requireAuth } from '@/app/api/utils';
import { QuoteStatus, UserRole } from '@prisma/client';

export async function GET() {
  const { session, error } = await requireAuth();
  if (error) return error;

  let quoteWhere: any = {};
  let contractWhere: any = {};

  if (session.role === UserRole.SELLER) {
    quoteWhere.sellerId = session.userId;
    contractWhere = {
      quote: {
        sellerId: session.userId,
      },
    };
  }

  const [
    totalQuotes,
    draftQuotes,
    pendingQuotes,
    approvedQuotes,
    rejectedQuotes,
    contractedQuotes,
    totalContracts,
    totalQuoteAmount,
    totalContractAmount,
  ] = await Promise.all([
    prisma.quote.count({ where: quoteWhere }),
    prisma.quote.count({ where: { ...quoteWhere, status: QuoteStatus.draft } }),
    prisma.quote.count({ where: { ...quoteWhere, status: QuoteStatus.pending_approval } }),
    prisma.quote.count({ where: { ...quoteWhere, status: QuoteStatus.approved } }),
    prisma.quote.count({ where: { ...quoteWhere, status: QuoteStatus.rejected } }),
    prisma.quote.count({ where: { ...quoteWhere, status: QuoteStatus.contracted } }),
    prisma.contract.count({ where: contractWhere }),
    prisma.quote.aggregate({
      where: quoteWhere,
      _sum: { finalAmount: true },
    }),
    prisma.contract.aggregate({
      where: contractWhere,
      _sum: { finalAmount: true },
    }),
  ]);

  const stats = {
    quotes: {
      total: totalQuotes,
      byStatus: {
        draft: draftQuotes,
        pending_approval: pendingQuotes,
        approved: approvedQuotes,
        rejected: rejectedQuotes,
        contracted: contractedQuotes,
      },
      totalAmount: Number(totalQuoteAmount._sum.finalAmount || 0),
    },
    contracts: {
      total: totalContracts,
      totalAmount: Number(totalContractAmount._sum.finalAmount || 0),
    },
    user: {
      id: session.userId,
      username: session.username,
      name: session.name,
      role: session.role,
    },
  };

  return apiResponse(stats);
}
