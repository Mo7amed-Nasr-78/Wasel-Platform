import type {
  VerificationOrderFilterResult,
  VerificationOrderQueryParams,
} from './verification-order-filter.types';

export function buildVerificationOrderFilter(
  query: VerificationOrderQueryParams,
): VerificationOrderFilterResult {
  const where: VerificationOrderFilterResult['where'] = {};

  if (query.status) {
    where.status = query.status;
  }

  if (query.createdAt) {
    const startOfDay = new Date(`${query.createdAt}T00:00:00.000Z`);
    const startOfNextDay = new Date(startOfDay);
    startOfNextDay.setUTCDate(startOfNextDay.getUTCDate() + 1);

    where.createdAt = {
      gte: startOfDay,
      lt: startOfNextDay,
    };
  }

  return {
    where,
    orderBy: {
      createdAt: 'desc',
    },
  };
}
