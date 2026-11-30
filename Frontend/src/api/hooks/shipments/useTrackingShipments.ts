import { useQuery } from "@tanstack/react-query";
import { trackingService } from "@/api/services/tracking.service";

export function useTrackingShipments() {
	return useQuery({
		queryKey: ["tracking"],
		queryFn: () => trackingService.getShipments(),
		// refetchInterval: 15000,
		retry: false,
	});
}
