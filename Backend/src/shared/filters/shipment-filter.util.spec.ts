import { buildShipmentFilter } from './shipment-filter.util';

describe('buildShipmentFilter', () => {
  it('applies a weight bound when only one side is provided', () => {
    expect(buildShipmentFilter({ minWeight: 0 }).where).toEqual({
      weight: { gt: 0 },
    });
    expect(buildShipmentFilter({ maxWeight: 100 }).where).toEqual({
      weight: { lte: 100 },
    });
  });

  it('searches by shipment ID and route', () => {
    expect(buildShipmentFilter({ search: 'WAS-123' }).where).toEqual({
      OR: [
        { shipmentId: { contains: 'WAS-123' } },
        { origin: { contains: 'WAS-123' } },
        { destination: { contains: 'WAS-123' } },
      ],
    });
  });
});
