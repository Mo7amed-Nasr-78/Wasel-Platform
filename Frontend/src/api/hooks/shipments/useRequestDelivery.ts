import { shipmentsService } from "@/api/services/shipments.service";
import type { CreateDeliveryRequestPayload } from "@/api/services/shipments.service";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import toast from "react-hot-toast";

export function useRequestDelivery(shipmentId: string | undefined) {
	const queryClient = useQueryClient();

	return useMutation({
		mutationKey: ["requestDelivery", shipmentId],
		mutationFn: (data: CreateDeliveryRequestPayload) => {
			if (!shipmentId) {
				throw new Error("Shipment ID is required");
			}
			return shipmentsService.requestDelivery(shipmentId, data);
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["userShipments"] });
			queryClient.invalidateQueries({
				queryKey: ["shipment", shipmentId],
			});
			toast.success("تم إرسال طلب تأكيد التسليم");
		},
		onError: (error) => {
			const message = isAxiosError(error)
				? error.response?.data?.message
				: "تعذر إرسال طلب تأكيد التسليم";
			toast.error(message || "تعذر إرسال طلب تأكيد التسليم");
		},
	});
}
