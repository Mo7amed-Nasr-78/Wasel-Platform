import { useMutation, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import toast from "react-hot-toast";
import {
	companiesService,
	type ReviewVerificationDocumentPayload,
} from "@/api/services/companies.service";

interface ReviewVerificationDocumentVariables {
	documentId: string;
	payload: ReviewVerificationDocumentPayload;
}

export function useReviewVerificationDocument() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: ({ documentId, payload }: ReviewVerificationDocumentVariables) =>
			companiesService.reviewVerificationDocument(documentId, payload),
		onSuccess: (_, { payload }) => {
			toast.success(
				payload.status === "VERIFIED"
					? "تم اعتماد المستند بنجاح"
					: "تم رفض المستند بنجاح",
			);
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
					: "تعذر تحديث حالة المستند",
			);
		},
	});
}
