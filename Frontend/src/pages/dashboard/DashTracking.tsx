import { useTrackingShipments } from "@/api/hooks/shipments/useTrackingShipments";
import type { TrackedShipment } from "@/api/services/tracking.service";
import Loader from "@/components/Loader";
import type { ColumnDef } from "@tanstack/react-table";
import { PiClock, PiMapPin, PiTruck, PiWarningCircle } from "react-icons/pi";
import DashHeader from "./components/DashHeader";
import { ReusableDataTable } from "./components/ReusableDataTable";
import { Button } from "@/components/ui/button";

function formatCoordinates(shipment: TrackedShipment) {
	const latitude = Number(shipment.trackingLatitude);
	const longitude = Number(shipment.trackingLongitude);

	if (
		shipment.trackingLatitude === undefined ||
		shipment.trackingLatitude === null ||
		shipment.trackingLatitude === "" ||
		shipment.trackingLongitude === undefined ||
		shipment.trackingLongitude === null ||
		shipment.trackingLongitude === "" ||
		!Number.isFinite(latitude) ||
		!Number.isFinite(longitude) ||
		latitude < -90 ||
		latitude > 90 ||
		longitude < -180 ||
		longitude > 180
	) {
		return "الموقع غير متاح";
	}

	return `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
}

function formatUpdatedAt(value: string) {
	const date = new Date(value);
	if (Number.isNaN(date.getTime())) return "غير متاح";

	return date.toLocaleString("ar-SA", {
		year: "numeric",
		month: "short",
		day: "numeric",
		hour: "2-digit",
		minute: "2-digit",
	});
}

const trackingColumns: ColumnDef<TrackedShipment, unknown>[] = [
	{
		accessorKey: "shipmentId",
		header: "رقم الشحنة",
		cell: ({ row }) => (
			<span className="font-mono text-sm font-semibold text-(--primary-color)">
				{row.original.shipmentId}
			</span>
		),
	},
	{
		accessorKey: "origin",
		header: "مسار الشحنة",
		cell: ({ row }) => (
			<div className="min-w-52">
				<p className="font-main text-sm text-(--primary-text)">
					{row.original.origin}
				</p>
				<p className="mt-1 font-main text-xs text-(--secondary-text)">
					إلى {row.original.destination}
				</p>
			</div>
		),
	},
	{
		accessorKey: "status",
		header: "الحالة",
		cell: () => (
			<span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 font-main text-xs font-medium text-emerald-700">
				<span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
				قيد التوصيل
			</span>
		),
	},
	{
		accessorKey: "trackingLatitude",
		header: "الموقع الحالي",
		cell: ({ row }) => (
			<span className="inline-flex items-center gap-1.5 whitespace-nowrap font-main text-sm text-(--secondary-text)">
				<PiMapPin className="shrink-0 text-base text-(--primary-color)" />
				{formatCoordinates(row.original)}
			</span>
		),
	},
	{
		accessorKey: "trackingEta",
		header: "الوقت المتوقع",
		cell: ({ row }) => (
			<span className="inline-flex items-center gap-1.5 whitespace-nowrap font-main text-sm text-(--secondary-text)">
				<PiClock className="shrink-0 text-base text-(--primary-color)" />
				{row.original.trackingEta || row.original.ETA || "غير متاح"}
			</span>
		),
	},
	{
		accessorKey: "updatedAt",
		header: "آخر تحديث",
		cell: ({ row }) => (
			<span className="whitespace-nowrap font-main text-sm text-(--secondary-text)">
				{formatUpdatedAt(row.original.updatedAt)}
			</span>
		),
	},
];

function DashTracking() {
	const { data, isLoading, isError, isFetching, refetch } = useTrackingShipments();
	const shipments: TrackedShipment[] = data?.data.shipments ?? [];

	if (isLoading) {
		return <Loader />;
	}

	return (
		<div className="flex h-full w-full flex-col overflow-hidden">
			<DashHeader title="تتبع الشحنات" />

			<div className="mb-4 flex items-center justify-between gap-4 rounded-xl border border-(--tertiary-color)/20 bg-(--secondary-color) px-4 py-3">
				<div className="flex min-w-0 items-center gap-3">
					<div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-(--primary-color)/10">
						<PiTruck className="text-xl text-(--primary-color)" />
					</div>
					<div className="min-w-0">
						<p className="font-main text-sm font-semibold text-(--primary-text)">
							الشحنات قيد التوصيل
						</p>
						<p className="font-main text-xs text-(--secondary-text)">
							{shipments.length.toLocaleString("ar-SA")} شحنة
						</p>
					</div>
				</div>
				<Button
					type="button"
					variant="outline"
					onClick={() => void refetch()}
					disabled={isFetching}
					className="shrink-0 font-main"
				>
					تحديث
				</Button>
			</div>

			{isError ? (
				<div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 rounded-xl border border-red-500/20 bg-(--secondary-color) p-8 text-center">
					<PiWarningCircle className="text-4xl text-red-500" />
					<p className="font-main text-base text-(--primary-text)">
						تعذر تحميل بيانات التتبع
					</p>
					<Button
						type="button"
						variant="outline"
						onClick={() => void refetch()}
						className="font-main"
					>
						إعادة المحاولة
					</Button>
				</div>
			) : shipments.length === 0 ? (
				<div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 rounded-xl border border-(--tertiary-color)/20 bg-(--secondary-color) p-8 text-center">
					<PiTruck className="text-4xl text-(--tertiary-color)" />
					<p className="font-main text-base text-(--secondary-text)">
						لا توجد شحنات قيد التوصيل حاليًا
					</p>
				</div>
			) : (
				<ReusableDataTable
					data={shipments}
					columns={trackingColumns}
					getRowId={(shipment) => shipment.id}
					totalLabel="شحنة"
				/>
			)}
		</div>
	);
}

export default DashTracking;
