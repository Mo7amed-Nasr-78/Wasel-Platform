import { UserQueryParams, UserFilterResult } from './user-filter.types';

export function buildUserFilter(query: UserQueryParams): UserFilterResult {
  const { search, role, isActive, verify, companyName, page, limit, sortBy, sortOrder } = query;

  const profileWhere: Record<string, any> = {
    ...(role ? { role } : {}),
    ...(typeof isActive === 'boolean' ? { isActive } : {}),
    ...(typeof verify === 'boolean' ? { verify } : {}),
  };

  const where: Record<string, any> = {};

  if (Object.keys(profileWhere).length) {
    where.profile = { is: profileWhere };
  }

  if (search) {
    where.OR = [
      { profile: { is: { username: { contains: search } } } },
      { profile: { is: { first_name: { contains: search } } } },
      { profile: { is: { last_name: { contains: search } } } },
      { profile: { is: { phone: { contains: search } } } },
      { company: { is: { companyName: { contains: search } } } },
    ];
  }

  if (companyName) {
    where.company = {
      is: { companyName: { contains: companyName } },
    };
  }

  const skip = page && limit ? (Number(page) - 1) * Number(limit) : undefined;
  const take = limit ? Number(limit) : undefined;

  const orderBy = sortBy
    ? { [sortBy]: sortOrder === 'asc' ? ('asc' as const) : ('desc' as const) }
    : { createAt: 'desc' as const };

  return { where, orderBy, skip, take };
}