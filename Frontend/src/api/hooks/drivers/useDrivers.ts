import { useQuery } from "@tanstack/react-query";
import { drievrsService } from "@/api/services/drivers.service";
import type { DriversQuery } from "@/api/services/drivers.service";

export function useDrivers(enabled = true, query?: DriversQuery) {
	return useQuery({
		queryKey: query ? ["drivers", query] : ["drivers"],
		queryFn: () => drievrsService.getDrivers(query),
		enabled,
	});
}
