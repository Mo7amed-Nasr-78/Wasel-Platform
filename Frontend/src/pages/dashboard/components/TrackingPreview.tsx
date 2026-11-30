import { useState } from "react";
import { useTrackingShipments } from "@/api/hooks/shipments/useTrackingShipments";
import type { TrackedShipment } from "@/api/services/tracking.service";
import Loader from "@/components/Loader";
import ShipmentMap from "@/components/ShipmentMap";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { PiMapPin, PiTruck, PiClock } from "react-icons/pi";

function isValidCoordinate(
	value: number | string | null | undefined,
	min: number,
	max: number,
) {
	if (value === undefined || value === null || value === "") return false;
	const coordinate = Number(value);
	return Number.isFinite(coordinate) && coordinate >= min && coordinate <= max;
}

function TrackingPreview() {
	const { data, isLoading, isError, refetch } = useTrackingShipments();
	const [selectedShipmentId, setSelectedShipmentId] = useState<string | null>(null);
	const shipments: TrackedShipment[] = data?.data.shipments ?? [];
	const selectedShipment =
		shipments.find((shipment) => shipment.id === selectedShipmentId) ??
		shipments[0] ??
		null;
	const hasCurrentLocation =
		selectedShipment !== null &&
		isValidCoordinate(selectedShipment.trackingLatitude, -90, 90) &&
		isValidCoordinate(selectedShipment.trackingLongitude, -180, 180);

	if (isLoading) {
		return <Loader />;
	}

	return (
		<div className="w-full rounded-20 border border-(--tertiary-color)/20 bg-(--secondary-color) p-6">
			<div className="mb-6 flex items-center justify-between gap-4">
				<div>
					<h2 className="font-main text-xl font-bold text-(--primary-text)">
						تتبع الشحنات
					</h2>
					<p className="mt-1 font-main text-sm text-(--secondary-text)">
						{shipments.length} شحنات قيد التوصيل
					</p>
				</div>
				<PiTruck className="shrink-0 text-2xl text-(--primary-color)" />
			</div>

			{isError ? (
				<div className="rounded-xl border border-red-500/20 bg-red-500/5 px-4 py-6 text-center">
					<p className="font-main text-sm text-(--primary-text)">
						تعذر تحميل بيانات التتبع. يرجى المحاولة مرة أخرى.
					</p>
					<Button
						type="button"
						variant="outline"
						className="mt-4"
						onClick={() => void refetch()}
					>
						إعادة المحاولة
					</Button>
				</div>
			) : (
				<>
					<div className="mb-6">
						<div className="mb-3 flex items-center justify-between gap-3">
							<h3 className="font-main font-semibold text-(--primary-text)">
								معاينة الموقع الحالي
							</h3>
							{selectedShipment && (
								<span className="truncate font-main text-xs text-(--secondary-text)">
									{selectedShipment.shipmentId}
								</span>
							)}
						</div>
						<div className="relative h-64 overflow-hidden rounded-xl border border-(--tertiary-color)/20 bg-(--primary-color)/5">
							{selectedShipment ? (
								<>
									<ShipmentMap
										key={selectedShipment.id}
										originLat={selectedShipment.origin_lat}
										originLng={selectedShipment.origin_lng}
										destinationLat={selectedShipment.destination_lat}
										destinationLng={selectedShipment.destination_lng}
										currentLatitude={selectedShipment.trackingLatitude}
										currentLongitude={selectedShipment.trackingLongitude}
										originName={selectedShipment.origin}
										destinationName={selectedShipment.destination}
									/>
									{!hasCurrentLocation && (
										<div className="absolute inset-x-3 bottom-3 z-[1000] rounded-lg bg-(--secondary-color)/95 px-3 py-2 text-center shadow-sm">
											<p className="font-main text-xs text-(--secondary-text)">
												لا تتوفر إحداثيات الموقع الحالي لهذه الشحنة
											</p>
										</div>
									)}
								</>
							) : (
								<div className="flex h-full flex-col items-center justify-center gap-2 text-(--secondary-text)">
									<PiMapPin className="text-3xl text-(--primary-color)" />
									<p className="font-main text-sm">
										لا توجد شحنات قيد التوصيل
									</p>
								</div>
							)}
						</div>
					</div>

					<div className="space-y-3">
						{shipments.map((shipment) => {
							const isSelected = shipment.id === selectedShipment?.id;
							const hasLocation =
								isValidCoordinate(shipment.trackingLatitude, -90, 90) &&
								isValidCoordinate(shipment.trackingLongitude, -180, 180);

							return (
								<button
									key={shipment.id}
									type="button"
									aria-pressed={isSelected}
									onClick={() => setSelectedShipmentId(shipment.id)}
									className={`w-full rounded-xl border p-4 text-start transition-colors ${
										isSelected
											? "border-(--primary-color)/50 bg-(--primary-color)/10"
											: "border-(--tertiary-color)/20 bg-(--secondary-color) hover:border-(--primary-color)/30 hover:bg-(--primary-color)/5"
									}`}
								>
									<div className="flex items-start gap-3">
										<div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-(--primary-color)/10">
											<PiTruck className="text-lg text-(--primary-color)" />
										</div>
										<div className="min-w-0 flex-1">
											<div className="flex items-center justify-between gap-2">
												<h4 className="truncate font-main font-bold text-(--primary-text)">
													{shipment.shipmentId}
												</h4>
												<span className="shrink-0 rounded-full bg-(--primary-color)/10 px-2 py-1 font-main text-xs text-(--primary-color)">
													{shipment.status}
												</span>
											</div>
											<p className="mt-1 truncate font-main text-sm text-(--secondary-text)">
												{shipment.origin} ← {shipment.destination}
											</p>
											<div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
												<span className="flex items-center gap-1.5 font-main text-xs text-(--secondary-text)">
													<PiMapPin className="text-base text-(--primary-color)" />
													{hasLocation
														? `${Number(shipment.trackingLatitude).toFixed(4)}, ${Number(shipment.trackingLongitude).toFixed(4)}`
														: "الموقع غير متاح"}
												</span>
												<span className="flex items-center gap-1.5 font-main text-xs text-(--secondary-text)">
													<PiClock className="text-base text-(--primary-color)" />
													{shipment.trackingEta || shipment.ETA || "الوقت المتوقع غير متاح"}
												</span>
											</div>
										</div>
									</div>
								</button>
							);
						})}
					</div>
				</>
			)}

			<Button asChild variant="outline" className="mt-6 h-11 w-full">
				<Link to="/dashboard/tracking">
					عرض كل التتبعات
				</Link>
			</Button>
		</div>
	);
}

export default TrackingPreview;
