import { useMutation, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import toast from "react-hot-toast";
import { deliveryRequestsService } from "@/api/services/delivery-requests.service";

export function useConfirmDeliveryRequest() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (requestId: string) =>
			deliveryRequestsService.confirm(requestId),
		onSuccess: () => {
			queryClient.invalidateQueries({
				queryKey: ["pendingDeliveryRequests"],
			});
			queryClient.invalidateQueries({ queryKey: ["userShipments"] });
			toast.success("تم تأكيد تسليم الشحنة");
		},
		onError: (error) => {
			const message = isAxiosError(error)
				? error.response?.data?.message
				: undefined;
			toast.error(
				typeof message === "string" && message
					? message
					: "تعذر تأكيد تسليم الشحنة",
			);
		},
	});
}
