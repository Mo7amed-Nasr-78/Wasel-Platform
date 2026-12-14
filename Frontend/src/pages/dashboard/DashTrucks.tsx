import { useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { useTrucks } from "@/api/hooks/trucks/useTrucks";
import TruckCard from "@/pages/dashboard/components/TruckCard";
import AddTruckDialog from "@/pages/dashboard/components/AddTruckDialog";
import { Button } from "@/components/ui/button";
import Loader from "@/components/Loader";
import { FileImage, Plus } from "lucide-react";
import {
	PiTruckTrailer,
	PiCheckCircle,
	PiWrench,
	PiSquaresFour,
	PiTable,
} from "react-icons/pi";
import DashHeader from "./components/DashHeader";
import type { Truck } from "@/shared/interfaces/Interfaces";
import DocumentPreviewDialog from "./components/DocumentPreviewDialog";
import { ReusableDataTable } from "./components/ReusableDataTable";

function DashTrucks() {
	const { data: trucksData, isLoading, error } = useTrucks();
	const [isDialogOpen, setIsDialogOpen] = useState(false);
	const [viewMode, setViewMode] = useState<"card" | "grid">("grid");
	const [selectedDocument, setSelectedDocument] = useState<{
		src: string;
		alt: string;
	} | null>(null);

	const trucks = (trucksData?.data || []) as Truck[];
	const stats = [
		{
			label: "إجمالي",
			value: trucks.length,
			icon: PiTruckTrailer,
			iconClass: "bg-(--primary-color)/10 text-(--primary-color)",
			valueClass: "text-(--primary-text)",
		},
		{
			label: "متاح",
			value: trucks.filter((truck) => truck.status === "AVAILABLE")
				.length,
			icon: PiCheckCircle,
			iconClass: "bg-green-100 text-green-600",
			valueClass: "text-green-600",
		},
		{
			label: "صيانة",
			value: trucks.filter((truck) => truck.status === "IN_MAINTENANCE")
				.length,
			icon: PiWrench,
			iconClass: "bg-orange-100 text-orange-600",
			valueClass: "text-orange-600",
		},
	];
	const columns = useMemo<ColumnDef<Truck>[]>(
		() => [
			{
				id: "image",
				header: "الصورة",
				cell: ({ row }) => {
					const truck = row.original;

					return truck.truck_front ? (
						<Button
							type="button"
							variant="ghost"
							size="icon-sm"
							onClick={() =>
								setSelectedDocument({
									src: truck.truck_front,
									alt: truck.truck_num,
								})
							}
							aria-label="عرض صورة الشاحنة"
						>
							<img
								src={truck.truck_front}
								alt={truck.truck_num}
								className="h-10 w-16 rounded-md object-cover"
							/>
						</Button>
					) : (
						<span className="text-gray-400">-</span>
					);
				},
			},
			{
				accessorKey: "truck_num",
				header: "رقم الشاحنة",
				cell: ({ row }) => (
					<span className="font-medium">
						{row.original.truck_num}
					</span>
				),
			},
			{
				accessorKey: "truck_type",
				header: "النوع",
			},
			{
				accessorKey: "truck_model",
				header: "الموديل",
			},
			{
				accessorKey: "status",
				header: "الحالة",
				cell: ({ row }) => {
					const status = row.original.status;
					const className =
						status === "AVAILABLE"
							? "bg-green-100 text-green-700"
							: status === "IN_MAINTENANCE"
								? "bg-orange-100 text-orange-700"
								: "bg-gray-100 text-gray-700";

					return (
						<span
							className={`rounded px-2 py-1 text-xs font-medium ${className}`}
						>
							{status === "AVAILABLE"
								? "متاح"
								: status === "IN_MAINTENANCE"
									? "صيانة"
									: "غير متاح"}
						</span>
					);
				},
			},
			{
				accessorKey: "verificationStatus",
				header: "التحقق",
				cell: ({ row }) =>
					row.original.verificationStatus === "VERIFIED"
						? "تم التحقق"
						: "قيد الانتظار",
			},
			{
				id: "documents",
				header: "المستندات",
				cell: ({ row }) => {
					const truck = row.original;
					const documents = [
						{
							src: truck.truck_license_front,
							alt: "رخصة الشاحنة - الأمام",
						},
						{
							src: truck.truck_license_back,
							alt: "رخصة الشاحنة - الخلف",
						},
					];

					return (
						<div className="flex items-center gap-1">
							{documents.map(
								(document) =>
									document.src && (
										<Button
											key={document.alt}
											type="button"
											variant="outline"
											size="icon-sm"
											onClick={() =>
												setSelectedDocument(document)
											}
											aria-label={document.alt}
										>
											<FileImage className="h-4 w-4" />
										</Button>
									),
							)}
						</div>
					);
				},
			},
			{
				id: "actions",
				header: "الإجراءات",
				cell: ({ row }) => (
					<TruckCard truck={row.original} actionsOnly />
				),
			},
		],
		[],
	);

	if (isLoading) {
		return (
			<div className="flex items-center justify-center h-screen">
				<Loader />
			</div>
		);
	}

	if (error) {
		return (
			<div className="flex flex-col items-center justify-center h-screen gap-4">
				<p className="text-red-500 text-lg">
					حدث خطأ أثناء تحميل الشاحنات
				</p>
				<p className="text-gray-600">
					{(error as Error).message}
				</p>
			</div>
		);
	}

	return (
		<div className="w-full h-full flex flex-col">
			<DashHeader title="الشاحنات" />

			<div className="mb-2 grid grid-cols-2 gap-3 sm:grid-cols-3">
				{stats.map(({ label, value, icon: Icon, iconClass, valueClass }) => (
					<div
						key={label}
						className="flex min-w-0 items-center gap-3 rounded-xl border border-(--tertiary-color)/20 bg-(--secondary-color) px-3 py-2.5"
					>
						<div
							className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${iconClass}`}
						>
							<Icon aria-hidden="true" className="h-5 w-5" />
						</div>
						<div className="min-w-0">
							<p className="truncate font-main text-xs text-(--secondary-text)">
								{label}
							</p>
							<p
								className={`font-main text-lg font-bold leading-tight ${valueClass}`}
							>
								{value.toLocaleString("ar-EG")}
							</p>
						</div>
					</div>
				))}
			</div>

			{/* Trucks Section */}
			<div className="flex-1 rounded-xl bg-transparent flex flex-col overflow-y-auto">
				<div className="py-2 border-b border-(--tertiary-color) flex items-center justify-between">
					<h3 className="font-main font-semibold text-lg text-(--primary-text)">
						عرض الشاحنات
					</h3>
					<div className="flex items-center gap-2">
						<Button
							size="sm"
							variant="ghost"
							onClick={() =>
								setViewMode(
									viewMode === "card"
										? "grid"
										: "card",
								)
							}
							aria-label={
								viewMode === "card"
									? "عرض جدولي"
									: "عرض بطاقات"
							}
							className="flex items-center gap-1.5"
						>
							{viewMode === "card" ? (
								<PiTable className="w-4 h-4" />
							) : (
								<PiSquaresFour className="w-4 h-4" />
							)}
							{viewMode === "card"
								? "عرض جدولي"
								: "عرض بطاقات"}
						</Button>
						<Button
							size={"sm"}
							onClick={() => setIsDialogOpen(true)}
							className="flex items-center gap-1.5 whitespace-nowrap text-base"
						>
							<Plus className="w-4 h-4" />
							إضافة شاحنة جديدة
						</Button>
					</div>
				</div>

				{trucks.length === 0 ? (
					<div className="flex-1 flex flex-col items-center justify-center">
						<p className="text-gray-500 text-lg mb-4">
							لا توجد شاحنات حالياً
						</p>
						<Button
							className="text-base"
							onClick={() => setIsDialogOpen(true)}
						>
							إضافة أول شاحنة
						</Button>
					</div>
				) : viewMode === "card" ? (
					<div className="flex-1 overflow-y-auto py-4">
						<div className="grid grid-cols-12 gap-4">
							{trucks.map((truck) => (
								<TruckCard
									key={truck.id}
									truck={truck}
								/>
							))}
						</div>
					</div>
				) : (
					<div className="min-h-0 flex-1 overflow-hidden pt-3">
						<ReusableDataTable
							data={trucks}
							columns={columns}
							getRowId={(truck) => truck.id}
							totalLabel="شاحنة"
							className="h-full"
						/>
					</div>
				)}
			</div>

			<DocumentPreviewDialog
				document={selectedDocument}
				onClose={() => setSelectedDocument(null)}
			/>

			{/* Add Truck Dialog */}
			<AddTruckDialog
				isOpen={isDialogOpen}
				onClose={() => setIsDialogOpen(false)}
			/>
		</div>
	);
}

export default DashTrucks;
