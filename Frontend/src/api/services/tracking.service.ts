import { privateHttpClient } from "../client/HttpClient";

export interface TrackedShipment {
	id: string;
	shipmentId: string;
	origin: string;
	destination: string;
	origin_lat?: number | string | null;
	origin_lng?: number | string | null;
	destination_lat?: number | string | null;
	destination_lng?: number | string | null;
	status: string;
	ETA?: string | null;
	trackingLatitude?: number | string | null;
	trackingLongitude?: number | string | null;
	trackingEta?: string | null;
	updatedAt: string;
}

export interface TrackingResponse {
	total: number;
	shipments: TrackedShipment[];
}

class TrackingService {
	getShipments() {
		return privateHttpClient.get<TrackingResponse>("/tracking");
	}
}

export const trackingService = new TrackingService();
