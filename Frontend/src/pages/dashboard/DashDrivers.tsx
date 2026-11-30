import { useCallback, useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { useDrivers } from "@/api/hooks/drivers/useDrivers";
import { useDeleteDriver } from "@/api/hooks/drivers/useDeleteDriver";
import DriverCard from "@/pages/dashboard/components/DriverCard";
import AddDriverDialog from "@/pages/dashboard/components/AddDriverDialog";
import DeleteConfirmationDialog from "@/pages/dashboard/components/DeleteConfirmationDialog";
import VacationActions from "@/pages/dashboard/components/VacationActions";
import { Button } from "@/components/ui/button";
import Loader from "@/components/Loader";
import { Plus, Trash2 } from "lucide-react";
import {
	PiUsers,
	PiClock,
	PiCheckCircle,
	PiSteeringWheel,
	PiPause,
	PiSquaresFour,
	PiTable,
} from "react-icons/pi";
import DashHeader from "./components/DashHeader";
import dayjs from "dayjs";
import type { Driver } from "@/shared/interfaces/Interfaces";
import { ReusableDataTable } from "./components/ReusableDataTable";

const statusLabel: Record<string, string> = {
	IN_WORK: "في العمل",
	IN_REST: "في الراحة",
	AVAILABLE: "متاح",
	PENDING: "قيد الانتظار",
};

const statusColor: Record<string, string> = {
	IN_WORK: "bg-green-100 text-green-700",
	IN_REST: "bg-red-100 text-red-700",
	AVAILABLE: "bg-blue-100 text-blue-700",
	PENDING: "bg-yellow-100 text-yellow-700",
};

const verificationStatusLabel: Record<string, string> = {
	VERIFIED: "موافق عليه",
	PENDING: "قيد الانتظار",
};

const verificationStatusColor: Record<string, string> = {
	VERIFIED: "bg-green-100 text-green-700",
	PENDING: "bg-yellow-100 text-yellow-700",
};

function DashDrivers() {
	const { data: driversData, isLoading, error } = useDrivers();
	const [isDialogOpen, setIsDialogOpen] = useState(false);
	const [viewMode, setViewMode] = useState<"card" | "grid">("grid");

	const { mutate: deleteDriver, isPending: isDeleting } = useDeleteDriver();
	const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
	const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

	const handleDeleteDriver = () => {
		if (!deleteTargetId) return;
		deleteDriver(deleteTargetId, {
			onSuccess: () => {
				setIsDeleteDialogOpen(false);
				setDeleteTargetId(null);
			},
		});
	};

	const openDeleteDialog = useCallback((driverId: string) => {
		setDeleteTargetId(driverId);
		setIsDeleteDialogOpen(true);
	}, []);

	const drivers = driversData?.data.drivers || [];
	const meta = driversData?.data.meta || {
		total: 0,
		pending: 0,
		available: 0,
		inWork: 0,
		inRest: 0,
	};
	const stats = [
		{
			label: "إجمالي",
			value: meta.total,
			icon: PiUsers,
			iconClass: "bg-(--primary-color)/10 text-(--primary-color)",
			valueClass: "text-(--primary-text)",
		},
		{
			label: "قيد الانتظار",
			value: meta.pending,
			icon: PiClock,
			iconClass: "bg-yellow-100 text-yellow-600",
			valueClass: "text-yellow-600",
		},
		{
			label: "متاح",
			value: meta.available,
			icon: PiCheckCircle,
			iconClass: "bg-green-100 text-green-600",
			valueClass: "text-green-600",
		},
		{
			label: "في العمل",
			value: meta.inWork,
			icon: PiSteeringWheel,
			iconClass: "bg-blue-100 text-blue-600",
			valueClass: "text-blue-600",
		},
		{
			label: "في الراحة",
			value: meta.inRest,
			icon: PiPause,
			iconClass: "bg-orange-100 text-orange-600",
			valueClass: "text-orange-600",
		},
	];
	const columns = useMemo<ColumnDef<Driver>[]>(
		() => [
			{
				id: "name",
				header: "الاسم",
				cell: ({ row }) => (
					<span className="font-medium">
						{row.original.first_name} {row.original.last_name}
					</span>
				),
			},
			{
				accessorKey: "phone",
				header: "رقم الهاتف",
			},
			{
				accessorKey: "national_id",
				header: "الرقم القومي",
			},
			{
				accessorKey: "age",
				header: "العمر",
			},
			{
				id: "vacationFrom",
				header: "تاريخ النزول",
				cell: ({ row }) =>
					row.original.currentDriverVacation
						? dayjs(
								row.original.currentDriverVacation.from_date,
							).format("DD MMMM YYYY")
						: "-",
			},
			{
				id: "vacationTo",
				header: "تاريخ العودة",
				cell: ({ row }) =>
					row.original.currentDriverVacation
						? dayjs(
								row.original.currentDriverVacation.to_date,
							).format("DD MMMM YYYY")
						: "-",
			},
			{
				accessorKey: "status",
				header: "الحالة",
				cell: ({ row }) => (
					<span
						className={`rounded px-2 py-1 text-xs font-medium ${
							statusColor[row.original.status] ||
							"bg-gray-100 text-gray-700"
						}`}
					>
						{statusLabel[row.original.status] ||
							row.original.status}
					</span>
				),
			},
			{
				accessorKey: "verificationStatus",
				header: "حالة التوثيق",
				cell: ({ row }) => (
					<span
						className={`rounded px-2 py-1 text-xs font-medium ${
							verificationStatusColor[
								row.original.verificationStatus
							] || "bg-gray-100 text-gray-700"
						}`}
					>
						{verificationStatusLabel[
							row.original.verificationStatus
						] || row.original.verificationStatus}
					</span>
				),
			},
			{
				id: "actions",
				header: "الإجراءات",
				cell: ({ row }) => (
					<div className="flex items-center gap-1">
						<VacationActions
							driver={row.original}
							variant="menu"
						/>
						<Button
							size="sm"
							variant="ghost"
							onClick={() => openDeleteDialog(row.original.id)}
							className="text-red-500"
							aria-label={`حذف السائق ${row.original.first_name} ${row.original.last_name}`}
						>
							<Trash2 className="h-4 w-4" />
						</Button>
					</div>
				),
			},
		],
		[openDeleteDialog],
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
					حدث خطأ أثناء تحميل السائقين
				</p>
				<p className="text-gray-600">
					{(error as Error).message}
				</p>
			</div>
		);
	}

	return (
		<div className="w-full h-full flex flex-col">
			<DashHeader title="السائقين" />
			<div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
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

			{/* Drivers Section */}
			<div className="flex-1 rounded-xl bg-transparent flex flex-col overflow-y-auto">
				<div className="py-2 border-b border-(--tertiary-color) flex items-center justify-between">
					<h3 className="font-main font-semibold text-lg text-(--primary-text)">
						عرض السائقين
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
							size="sm"
							onClick={() => setIsDialogOpen(true)}
							className="flex items-center gap-1.5 whitespace-nowrap"
						>
							<Plus className="w-4 h-4" />
							إضافة سائق جديد
						</Button>
					</div>
				</div>

				{drivers.length === 0 ? (
					<div className="flex-1 flex flex-col items-center justify-center">
						<p className="text-gray-500 text-lg mb-4">
							لا توجد سائقين حالياً
						</p>
						<Button
							size="sm"
							onClick={() => setIsDialogOpen(true)}
							className="flex items-center gap-1.5 whitespace-nowrap"
						>
							<Plus className="w-4 h-4" />
							إضافة سائق جديد
						</Button>
					</div>
				) : viewMode === "card" ? (
					<div className="flex-1 overflow-y-auto py-4">
						<div className="grid grid-cols-12 gap-4">
							{drivers.map((driver) => (
								<DriverCard
									key={driver.id}
									driver={driver}
								/>
							))}
						</div>
					</div>
				) : (
					<div className="min-h-0 flex-1 overflow-hidden pt-3">
						<ReusableDataTable
							data={drivers}
							columns={columns}
							getRowId={(driver) => driver.id}
							getRowClassName={(driver) =>
								driver.status === "IN_REST" ? "bg-red-50" : undefined
							}
							totalLabel="سائق"
							className="h-full"
						/>
					</div>
				)}
			</div>

			{/* Add Driver Dialog */}
			<AddDriverDialog
				isOpen={isDialogOpen}
				onClose={() => setIsDialogOpen(false)}
			/>

			{/* Delete Confirmation Dialog */}
			<DeleteConfirmationDialog
				isOpen={isDeleteDialogOpen}
				onClose={() => setIsDeleteDialogOpen(false)}
				onConfirm={handleDeleteDriver}
				title="حذف السائق"
				description="هل أنت متأكد من رغبتك في حذف هذا السائق؟ هذا الإجراء لا يمكن التراجع عنه."
				isLoading={isDeleting}
			/>
		</div>
	);
}

export default DashDrivers;
