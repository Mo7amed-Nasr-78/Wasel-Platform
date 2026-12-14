import { privateHttpClient } from "../client/HttpClient";

export interface CreateDeliveryRequestPayload {
	note?: string;
	proofUrl?: string;
}

class ShipmentsService {
	getShipment(id: string | undefined) {
		return privateHttpClient.get(`/shipments/${id}`);
	}

	getShipments(query?: Record<string, unknown>) {
		const params = query && new URLSearchParams(
			Object.entries(query).map(([key, value]) => [
				key,
				String(value),	
			]),
		);
		return privateHttpClient.get(`/shipments?${params}`);
	}

	getShipmentOffers(shipmentId: string) {
		return privateHttpClient.get(`/shipments/${shipmentId}/offers`);
	}

	createShipment(data: Record<string, unknown> | FormData) {
		return privateHttpClient.post("/shipments/create", data);
	}

	updateShipment(id: string | undefined, data: Record<string, unknown>) {
		return privateHttpClient.put(`/shipments/${id}`, data);
	}

	deleteShipment(id: string | undefined) {
		return privateHttpClient.delete(`/shipments/${id}`);
	}

	assignShipment(id: string | undefined, data: Record<string, unknown>) {
		return privateHttpClient.post(`/shipments/${id}/assign`, data);
	}

	requestDelivery(
		id: string,
		data: CreateDeliveryRequestPayload,
	) {
		return privateHttpClient.post(
			`/shipments/${id}/delivery-request/`,
			data,
		);
	}
}

export const shipmentsService = new ShipmentsService();
