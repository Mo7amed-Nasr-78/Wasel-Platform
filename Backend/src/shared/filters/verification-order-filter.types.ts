import type { VerificationOrderStatus, Prisma } from '@prisma/client';

export interface VerificationOrderQueryParams {
  status?: VerificationOrderStatus;
  createdAt?: string;
}

export interface VerificationOrderFilterResult {
  where: Prisma.VerificationOrderWhereInput;
  orderBy: Prisma.VerificationOrderOrderByWithRelationInput;
}
