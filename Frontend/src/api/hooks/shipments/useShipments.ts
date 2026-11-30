import { useQuery } from "@tanstack/react-query";
import { shipmentsService } from "@/api/services/shipments.service";
import type { ShipmentFilter } from "@/shared/interfaces/Interfaces";

export function useShipments(query?: Partial<ShipmentFilter>) {
	const queryParams =
		query &&
		Object.fromEntries(
			Object.entries(query).filter(([, value]) => {
				if (Array.isArray(value)) return value.length > 0;
				return value !== undefined && value !== null && value !== "" && value !== false;
			}),
		);

	return useQuery({
		queryKey: ["shipments", query],
		queryFn: () => shipmentsService.getShipments(queryParams),
		retry: false,
	});
}
