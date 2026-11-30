import { useMutation } from "@tanstack/react-query";
import axios from "axios";
import toast from "react-hot-toast";
import { companiesService } from "@/api/services/companies.service";

export function useCreateVerificationOrder() {
	return useMutation({
		mutationFn: (formData: FormData) =>
			companiesService.createVerificationOrder(formData),
		onSuccess: () => {
			toast.success("تم إرسال طلب توثيق الشركة بنجاح");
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
					: "تعذر إرسال طلب التوثيق",
			);
		},
	});
}
