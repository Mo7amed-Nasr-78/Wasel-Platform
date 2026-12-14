import { useQuery } from "@tanstack/react-query";
import { deliveryRequestsService } from "@/api/services/delivery-requests.service";

export function usePendingDeliveryRequests() {
	return useQuery({
		queryKey: ["pendingDeliveryRequests"],
		queryFn: () => deliveryRequestsService.getPending(),
		retry: false,
	});
}
