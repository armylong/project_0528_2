import type { QuoteStatusType } from './types';

type QuoteStatusTransition = {
  from: QuoteStatusType[];
  to: QuoteStatusType;
  action: string;
  allowedRoles: string[];
};

export const QuoteStatusTransitions: QuoteStatusTransition[] = [
  {
    from: ['draft'],
    to: 'pending_approval',
    action: 'submit',
    allowedRoles: ['SELLER', 'MANAGER'],
  },
  {
    from: ['pending_approval'],
    to: 'approved',
    action: 'approve',
    allowedRoles: ['MANAGER'],
  },
  {
    from: ['pending_approval'],
    to: 'rejected',
    action: 'reject',
    allowedRoles: ['MANAGER'],
  },
  {
    from: ['rejected'],
    to: 'draft',
    action: 'revert',
    allowedRoles: ['SELLER', 'MANAGER'],
  },
  {
    from: ['approved'],
    to: 'contracted',
    action: 'contract',
    allowedRoles: ['SELLER', 'MANAGER'],
  },
];

export function canTransition(
  currentStatus: QuoteStatusType,
  action: string,
  userRole: string
): boolean {
  const transition = QuoteStatusTransitions.find(
    (t) => t.action === action && t.from.includes(currentStatus)
  );

  if (!transition) {
    return false;
  }

  return transition.allowedRoles.includes(userRole);
}

export function getNextStatus(currentStatus: QuoteStatusType, action: string): QuoteStatusType | null {
  const transition = QuoteStatusTransitions.find(
    (t) => t.action === action && t.from.includes(currentStatus)
  );

  return transition ? transition.to : null;
}

export function getAvailableActions(status: QuoteStatusType, userRole: string): string[] {
  return QuoteStatusTransitions.filter(
    (t) => t.from.includes(status) && t.allowedRoles.includes(userRole)
  ).map((t) => t.action);
}

export const StatusDisplayNames: Record<QuoteStatusType, string> = {
  draft: '草稿',
  pending_approval: '待审批',
  approved: '已通过',
  rejected: '已驳回',
  contracted: '已转合同',
};

export const StatusColors: Record<QuoteStatusType, string> = {
  draft: 'bg-gray-100 text-gray-700',
  pending_approval: 'bg-warning-100 text-warning-700',
  approved: 'bg-success-100 text-success-700',
  rejected: 'bg-danger-100 text-danger-700',
  contracted: 'bg-primary-100 text-primary-700',
};

export { QuoteStatusType, UserRoleType, QuoteStatusValues, UserRoleValues } from './types';
