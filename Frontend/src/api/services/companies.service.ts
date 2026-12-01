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

export interface VerificationDocument {
	id: string;
	documentType: string;
	fileUrl: string;
	status: VerificationDocumentReviewStatus | "PENDING";
	rejectionReason: string | null;
	expiryDate: string | null;
	verifiedAt: string | null;
	uploadedAt: string;
	companyId: string;
	verificationOrderId: string;
}

export interface CurrentVerificationOrder {
	id: string;
	status: VerificationOrderStatus;
	reviewNotes: string | null;
	createdAt: string;
	updatedAt: string;
	companyId: string;
	verificationDocuments: VerificationDocument[];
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

	getCurrentVerificationOrder() {
		return privateHttpClient.get<CurrentVerificationOrder | null>(
			"/companies/verification-orders/current",
		);
	}

	replaceVerificationDocument(documentId: string, formData: FormData) {
		return privateHttpClient.patch(
			`/companies/verification-documents/${documentId}/replace`,
			formData,
			{ headers: { "Content-Type": "multipart/form-data" } },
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
