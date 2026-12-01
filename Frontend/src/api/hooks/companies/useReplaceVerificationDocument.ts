import { useMutation, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import toast from "react-hot-toast";
import { companiesService } from "@/api/services/companies.service";

export function useReplaceVerificationDocument() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: ({
			documentId,
			file,
		}: {
			documentId: string;
			file: File;
		}) => {
			const formData = new FormData();
			formData.append("file", file);
			return companiesService.replaceVerificationDocument(
				documentId,
				formData,
			);
		},
		onSuccess: () => {
			toast.success("تم استبدال المستند بنجاح");
			queryClient.invalidateQueries({
				queryKey: ["current-verification-order"],
			});
		},
		onError: (error) => {
			const responseMessage = axios.isAxiosError(error)
				? error.response?.data?.message
				: undefined;
			const message = Array.isArray(responseMessage)
				? responseMessage.join("، ")
				: responseMessage;
			oast.error(
				typeof message === "string" && message.length > 0
					? message
					: "تعذر استبدال المستند",
			);
		},
	});
}
