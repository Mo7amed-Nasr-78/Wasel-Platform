import { useMutation, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import toast from "react-hot-toast";
import { companiesService } from "@/api/services/companies.service";

export function useVerifyCompany() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (companyId: string) =>
			companiesService.verifyCompany(companyId),
		onSuccess: () => {
			toast.success("تم توثيق الشركة بنجاح");
			queryClient.invalidateQueries({
				queryKey: ["verification-orders"],
			});
		},
		onError: (error) => {
			const responseMessage = axios.isAxiosError(error)
				? error.response?.data?.message
				: undefined;
			const message = Array.isArray(responseMessage)
				? responseMessage.join("، ")
				: responseMessage;

			toast.error(
				typeof message === "string" && message.length > 0
					? message
					: "تعذر توثيق الشركة",
			);
		},
	});
}
