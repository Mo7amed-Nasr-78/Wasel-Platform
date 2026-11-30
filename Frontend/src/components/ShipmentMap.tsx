import {
	MapContainer,
	TileLayer,
	Marker,
	Popup,
	Polyline,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Fix for default markers
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
	iconRetinaUrl:
		"https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.3.1/images/marker-icon-2x.png",
	iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.3.1/images/marker-icon.png",
	shadowUrl:
		"https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.3.1/images/marker-shadow.png",
});

interface ShipmentMapProps {
	originLat?: number | string | null;
	originLng?: number | string | null;
	destinationLat?: number | string | null;
	destinationLng?: number | string | null;
	currentLatitude?: number | string | null;
	currentLongitude?: number | string | null;
	originName?: string;
	destinationName?: string;
}

function parseCoordinate(
	value: number | string | null | undefined,
	min: number,
	max: number,
): number | undefined {
	const coordinate =
		typeof value === "number"
			? value
			: typeof value === "string" && value.trim()
				? Number(value)
				: Number.NaN;

	return Number.isFinite(coordinate) && coordinate >= min && coordinate <= max
		? coordinate
		: undefined;
}

export default function ShipmentMap({
	originLat,
	originLng,
	destinationLat,
	destinationLng,
	currentLatitude,
	currentLongitude,
	originName = "نقطة الانطلاق",
	destinationName = "نقطة الوصول",
}: ShipmentMapProps) {
	const originLatitude = parseCoordinate(originLat, -90, 90);
	const originLongitude = parseCoordinate(originLng, -180, 180);
	const destinationLatitude = parseCoordinate(destinationLat, -90, 90);
	const destinationLongitude = parseCoordinate(destinationLng, -180, 180);
	const originPosition: [number, number] | undefined =
		originLatitude !== undefined && originLongitude !== undefined
			? [originLatitude, originLongitude]
			: undefined;
	const destinationPosition: [number, number] | undefined =
		destinationLatitude !== undefined && destinationLongitude !== undefined
			? [destinationLatitude, destinationLongitude]
			: undefined;
	const trackingLatitude = parseCoordinate(currentLatitude, -90, 90);
	const trackingLongitude = parseCoordinate(currentLongitude, -180, 180);
	const currentPosition: [number, number] | undefined =
		trackingLatitude !== undefined && trackingLongitude !== undefined
			? [trackingLatitude, trackingLongitude]
			: undefined;

	// Default center if coordinates are not available
	const defaultCenter: [number, number] = [24.7136, 46.6753];

	// Calculate center point between origin and destination
	let center = defaultCenter;
	let bounds: [[number, number], [number, number]] | null = null;

	if (originPosition && destinationPosition) {
		const centerLat = (originPosition[0] + destinationPosition[0]) / 2;
		const centerLng = (originPosition[1] + destinationPosition[1]) / 2;
		center = [centerLat, centerLng];
		bounds = [
			[
				Math.min(originPosition[0], destinationPosition[0]) - 0.1,
				Math.min(originPosition[1], destinationPosition[1]) - 0.1,
			],
			[
				Math.max(originPosition[0], destinationPosition[0]) + 0.1,
				Math.max(originPosition[1], destinationPosition[1]) + 0.1,
			],
		];
	} else if (originPosition || destinationPosition) {
		center = originPosition || destinationPosition || defaultCenter;
	}

	if (currentPosition) {
		center = currentPosition;
		bounds = null;
	}

	return (
		<div className="w-full h-full rounded-10">
			<MapContainer
				center={center}
				zoom={currentPosition ? 9 : 6}
				bounds={bounds || undefined}
				style={{
					height: "100%",
					width: "100%",
					borderRadius: "10px",
				}}
				className="rounded-10"
			>
				<TileLayer
					url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
					attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
				/>

				{/* Origin Marker */}
				{originPosition && (
					<Marker
						position={originPosition}
						icon={
							new L.Icon({
								iconUrl: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png",
								shadowUrl:
									"https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png",
								iconSize: [25, 41],
								iconAnchor: [12, 41],
								popupAnchor: [1, -34],
								shadowSize: [41, 41],
							})
						}
					>
						<Popup>
							<div className="text-center">
								<p className="font-main font-medium text-sm text-(--primary-text)">
									📍 {originName}
								</p>
								<p className="font-main text-xs text-(--secondary-text)">
									{originPosition[0].toFixed(4)},{" "}
									{originPosition[1].toFixed(4)}
								</p>
							</div>
						</Popup>
					</Marker>
				)}

				{/* Destination Marker */}
				{destinationPosition && (
					<Marker
						position={destinationPosition}
						icon={
							new L.Icon({
								iconUrl: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png",
								shadowUrl:
									"https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png",
								iconSize: [25, 41],
								iconAnchor: [12, 41],
								popupAnchor: [1, -34],
								shadowSize: [41, 41],
							})
						}
					>
						<Popup>
							<div className="text-center">
								<p className="font-main font-medium text-sm text-(--primary-text)">
									📍 {destinationName}
								</p>
								<p className="font-main text-xs text-(--secondary-text)">
									{destinationPosition[0].toFixed(4)}
									,{" "}
									{destinationPosition[1].toFixed(4)}
								</p>
							</div>
						</Popup>
					</Marker>
				)}

				{currentPosition && (
					<Marker
						position={currentPosition}
						icon={
							new L.Icon({
								iconUrl: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png",
								shadowUrl:
									"https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png",
								iconSize: [25, 41],
								iconAnchor: [12, 41],
								popupAnchor: [1, -34],
								shadowSize: [41, 41],
							})
						}
					>
						<Popup>
							<div className="text-center">
								<p className="font-main font-medium text-sm text-(--primary-text)">
									الموقع الحالي
								</p>
								<p className="font-main text-xs text-(--secondary-text)">
									{currentPosition[0].toFixed(4)},{" "}
									{currentPosition[1].toFixed(4)}
								</p>
							</div>
						</Popup>
					</Marker>
				)}

				{/* Route Line */}
				{originPosition && destinationPosition && (
					<Polyline
						positions={[originPosition, destinationPosition]}
						color="#0066cc"
						weight={3}
						opacity={0.8}
						dashArray="5, 5"
					/>
				)}
			</MapContainer>
		</div>
	);
}
