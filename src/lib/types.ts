export type QuoteStatusType = 
  | 'draft' 
  | 'pending_approval' 
  | 'approved' 
  | 'rejected' 
  | 'contracted';

export type UserRoleType = 'SELLER' | 'MANAGER';

export type ApprovalActionType = 'APPROVE' | 'REJECT';

export const QuoteStatusValues: QuoteStatusType[] = [
  'draft',
  'pending_approval',
  'approved',
  'rejected',
  'contracted',
];

export const UserRoleValues: UserRoleType[] = ['SELLER', 'MANAGER'];

export const ApprovalActionValues: ApprovalActionType[] = ['APPROVE', 'REJECT'];
