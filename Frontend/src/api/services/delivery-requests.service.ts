import { privateHttpClient } from "../client/HttpClient";

export interface DeliveryRequest {
	id: string;
	shipmentId: string;
	driverId: string;
	ownerId: string;
	status: "PENDING" | "CONFIRMED" | "REJECTED";
	proofUrl: string | null;
	note: string | null;
	rejectReason: string | null;
	requestedAt: string;
	reviewedAt: string | null;
	driver: {
		id: string;
		driverId: string;
		first_name: string;
		last_name: string;
	};
	shipment: {
		id: string;
		shipmentId: string;
		origin: string;
		destination: string;
		status: string;
		deliveryAt: string | null;
	};
}

export interface RejectDeliveryRequestPayload {
	rejectReason: string;
}

class DeliveryRequestsService {
	getPending() {
		return privateHttpClient.get<DeliveryRequest[]>(
			"/delivery-requests/pending",
		);
	}

	confirm(requestId: string) {
		return privateHttpClient.post(
			`/delivery-requests/${requestId}/confirm`,
			{},
		);
	}

	reject(requestId: string, payload: RejectDeliveryRequestPayload) {
		return privateHttpClient.post(
			`/delivery-requests/${requestId}/reject`,
			payload,
		);
	}
}

export const deliveryRequestsService = new DeliveryRequestsService();
