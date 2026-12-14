import { useMutation, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import toast from "react-hot-toast";
import {
	deliveryRequestsService,
	type RejectDeliveryRequestPayload,
} from "@/api/services/delivery-requests.service";

export function useRejectDeliveryRequest() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: ({
			requestId,
			payload,
		}: {
			requestId: string;
			payload: RejectDeliveryRequestPayload;
		}) => deliveryRequestsService.reject(requestId, payload),
		onSuccess: () => {
			queryClient.invalidateQueries({
				queryKey: ["pendingDeliveryRequests"],
			});
			queryClient.invalidateQueries({ queryKey: ["userShipments"] });
			toast.success("تم رفض طلب التسليم");
		},
		onError: (error) => {
			const message = isAxiosError(error)
				? error.response?.data?.message
				: undefined;
			toast.error(
				typeof message === "string" && message
					? message
					: "تعذر رفض طلب التسليم",
			);
		},
	});
}
