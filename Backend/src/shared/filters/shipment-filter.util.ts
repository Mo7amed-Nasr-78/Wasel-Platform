import { ShipmentQueryParams, ShipmentFilterResult } from './shipment-filter.types';

function buildNumericRange(minimum?: number, maximum?: number) {
  const range: { gt?: number; lte?: number } = {};

  if (minimum !== undefined && Number.isFinite(Number(minimum))) {
    range.gt = Number(minimum);
  }

  if (maximum !== undefined && Number.isFinite(Number(maximum))) {
    range.lte = Number(maximum);
  }

  return Object.keys(range).length > 0 ? range : undefined;
}

export function buildShipmentFilter(query: ShipmentQueryParams): ShipmentFilterResult {
  const {
    type,
    status,
    goodsType,
    packaging,
    budgetType,
    paymentType,
    minWeight,
    maxWeight,
    minLength,
    maxLength,
    minWidth,
    maxWidth,
    minHeight,
    maxHeight,
    pickupAt,
    deliveryAt,
    urgent,
    stacking,
    additionalInsurance,
    twoDrivers,
    noFriday,
    search,
    page,
    limit,
    sortBy,
    sortOrder,
  } = query;

  const weightRange = buildNumericRange(minWeight, maxWeight);
  const lengthRange = buildNumericRange(minLength, maxLength);
  const widthRange = buildNumericRange(minWidth, maxWidth);
  const heightRange = buildNumericRange(minHeight, maxHeight);

  const where = {
    ...(type ? { shipmentType: type } : {}),
    ...(status
      ? {
          status: {
            in: Array.isArray(status)
              ? status.map((s) => s.trim().toUpperCase())
              : status.split(',').map((s) => s.trim().toUpperCase()),
          },
        }
      : {}),
    ...(goodsType ? { goodsType } : {}),
    ...(packaging ? { packaging } : {}),
    ...(budgetType ? { budgetType } : {}),
    ...(paymentType ? { paymentType } : {}),
    ...(urgent ? { urgent: true } : {}),
    ...(stacking ? { stacking: true } : {}),
    ...(additionalInsurance ? { additionalInsurance: true } : {}),
    ...(twoDrivers ? { twoDrivers: true } : {}),
    ...(noFriday ? { noFriday: true } : {}),
    ...(weightRange ? { weight: weightRange } : {}),
    ...(lengthRange ? { length: lengthRange } : {}),
    ...(widthRange ? { width: widthRange } : {}),
    ...(heightRange ? { height: heightRange } : {}),
    ...(pickupAt
      ? {
          pickupAt: {
            gte: new Date(`${pickupAt}T00:00:00.000Z`),
            lte: new Date(`${pickupAt}T23:59:59.999Z`),
          },
        }
      : {}),
    ...(deliveryAt
      ? {
          deliveryAt: {
            gte: new Date(`${deliveryAt}T00:00:00.000Z`),
            lte: new Date(`${deliveryAt}T23:59:59.999Z`),
          },
        }
      : {}),
    ...(search
      ? {
          OR: [
            { shipmentId: { contains: search } },
            { origin: { contains: search } },
            { destination: { contains: search } },
          ],
        }
      : {}),
  };

  const skip = page && limit ? (Number(page) - 1) * Number(limit) : undefined;
  const take = limit ? Number(limit) : undefined;

  const orderBy = sortBy
    ? { [sortBy]: sortOrder === 'asc' ? 'asc' as const : 'desc' as const }
    : { createAt: 'desc' as const };

  return { where, orderBy, skip, take };
}
