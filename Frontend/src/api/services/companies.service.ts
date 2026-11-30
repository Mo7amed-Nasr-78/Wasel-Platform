import { privateHttpClient } from "../client/HttpClient";

export type VerificationOrderStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface VerificationOrdersQuery {
	status?: VerificationOrderStatus;
	createdAt?: string;
}

export type VerificationDocumentReviewStatus = "VERIFIED" | "REJECTED";

export interface ReviewVerificationDocumentPayload {
	status: VerificationDocumentReviewStatus;
	rejectionReason?: string;
}

class CompaniesService {
	getVerificationOrders(query?: VerificationOrdersQuery) {
		const params = new URLSearchParams();
		if (query?.status) params.set("status", query.status);
		if (query?.createdAt) params.set("createdAt", query.createdAt);

		const queryString = params.toString();
		return privateHttpClient.get(
			`/companies/verification-orders${queryString ? `?${queryString}` : ""}`,
		);
	}

	createVerificationOrder(formData: FormData) {
		return privateHttpClient.post(
			"/companies/verification-orders",
			formData,
			{
				headers: {
					"Content-Type": "multipart/form-data",
				},
			},
		);
	}

	reviewVerificationDocument(
		documentId: string,
		payload: ReviewVerificationDocumentPayload,
	) {
		return privateHttpClient.patch(
			`/companies/verification-documents/${documentId}/review`,
			payload,
		);
	}

	verifyCompany(companyId: string) {
		return privateHttpClient.patch(
			`/companies/${companyId}/verify`,
			{},
		);
	}
}

export const companiesService = new CompaniesService();
