import { useEffect, useMemo, useState } from "react";
import { socket } from "@/socket/socket";
import type { Shipment } from "@/shared/interfaces/Interfaces";

export type TrackingSnapshot = {
	latitude: number;
	longitude: number;
	eta: string;
};

const EARTH_RADIUS_KM = 6371;

const toRadians = (value: number) => (value * Math.PI) / 180;

const getDistanceKm = (
	lat1: number,
	lon1: number,
	lat2: number,
	lon2: number,
) => {
	const dLat = toRadians(lat2 - lat1);
	const dLon = toRadians(lon2 - lon1);

	const a =
		Math.sin(dLat / 2) ** 2 +
		Math.cos(toRadians(lat1)) *
			Math.cos(toRadians(lat2)) *
			Math.sin(dLon / 2) ** 2;

	return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(a));
};

const formatEtaText = (minutes: number): string => {
	if (!Number.isFinite(minutes) || minutes <= 0) {
		return "قريب من الوصول";
	}

	if (minutes < 60) {
		return `${minutes} دقيقة`;
	}

	const hours = Math.floor(minutes / 60);
	const remainingMinutes = minutes % 60;

	if (remainingMinutes === 0) {
		return `${hours} ساعة`;
	}

	return `${hours} ساعة و ${remainingMinutes} دقيقة`;
};

const calculateEtaMinutes = (
	currentLatitude: number,
	currentLongitude: number,
	targetLatitude?: number,
	targetLongitude?: number,
) => {
	if (
		targetLatitude === undefined ||
		targetLongitude === undefined ||
		!Number.isFinite(targetLatitude) ||
		!Number.isFinite(targetLongitude)
	) {
		return null;
	}

	const distanceKm = getDistanceKm(
		currentLatitude,
		currentLongitude,
		targetLatitude,
		targetLongitude,
	);

	if (distanceKm <= 0) {
		return 0;
	}

	const averageSpeedKmh = 45;
	return Math.max(1, Math.round((distanceKm / averageSpeedKmh) * 60));
};

export function useRealtimeTracking(shipments: Shipment[]) {
	const [liveTracking, setLiveTracking] = useState<
		Record<string, TrackingSnapshot>
	>({});

	const shipmentIds = useMemo(
		() =>
			shipments
				.map((shipment) => shipment.id || shipment.shipmentId)
				.filter(Boolean) as string[],
		[shipments],
	);

	useEffect(() => {
		if (!shipmentIds.length || !("geolocation" in navigator)) {
			return;
		}

		const updateTracking = () => {
			navigator.geolocation.getCurrentPosition(
				(position) => {
					const latitude = position.coords.latitude;
					const longitude = position.coords.longitude;

					setLiveTracking((previous) => {
						const next: Record<
							string,
							TrackingSnapshot
						> = { ...previous };

						shipments.forEach((shipment) => {
							const shipmentId =
								shipment.id ||
								shipment.shipmentId;
							if (!shipmentId) return;

							const targetLatitude = Number(
								shipment.destination_lat ??
									shipment.origin_lat ??
									0,
							);
							const targetLongitude = Number(
								shipment.destination_lng ??
									shipment.origin_lng ??
									0,
							);

							const etaMinutes =
								calculateEtaMinutes(
									latitude,
									longitude,
									targetLatitude,
									targetLongitude,
								);

							const eta =
								etaMinutes === null
									? "غير متاح"
									: formatEtaText(
											etaMinutes,
										);

							next[shipmentId] = {
								latitude,
								longitude,
								eta,
							};

							socket.emit("update-tracking", {
								shipmentId,
								latitude,
								longitude,
								eta,
								updatedAt:
									new Date().toISOString(),
							});
						});

						return next;
					});
				},
				(error) => {
					console.warn("Geolocation error:", error);
				},
				{
					enableHighAccuracy: true,
					timeout: 8000,
					maximumAge: 0,
				},
			);
		};

		updateTracking();
		const intervalId = window.setInterval(updateTracking, 10000);

		return () => {
			window.clearInterval(intervalId);
		};
	}, [shipmentIds, shipments]);

	return liveTracking;
}
