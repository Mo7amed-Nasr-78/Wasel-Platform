import { useAssignShipment } from "@/api/hooks/shipments/useAssignShipment";
import { useUserShipments } from "@/api/hooks/user/useUserShipments";
import { useProps } from "@/components/PropsProvider";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import type {
	Driver,
	Shipment,
	ShipmentFilter,
	Truck,
} from "@/shared/interfaces/Interfaces";
import { useMemo, useState } from "react";
import type { CellContext, ColumnDef } from "@tanstack/react-table";
import { ReusableDataTable } from "./ReusableDataTable";
import { PiCheckCircle, PiEye, PiMapPin, PiTruck } from "react-icons/pi";
import { Link } from "react-router-dom";
import { useDrivers } from "@/api/hooks/drivers/useDrivers";
import { useTrucks } from "@/api/hooks/trucks/useTrucks";
import Can from "@/components/Can";
import DeliveryRequestDialog from "./DeliveryRequestDialog";

const activeShipmentFilters: ShipmentFilter = {
	search: "",
	type: "",
	urgent: false,
	status: [
		"PENDING",
		"IN_PROGRESS",
		"IN_TRANSIT",
		"DELIVERY_REQUESTED",
		"DELAYED",
		"CANCELLED",
		"SUSPENDED",
	],
	minWeight: undefined,
	maxWeight: undefined,
	pickupAt: undefined,
	deliveryAt: undefined,
};

const getStatusBadgeColor = (
	status:
		| "PENDING"
		| "IN_PROGRESS"
		| "IN_TRANSIT"
		| "DELIVERY_REQUESTED"
		| "DELAYED"
		| "DELIVERED"
		| "CANCELLED"
		| "SUSPENDED"
		| undefined,
): {
	bg: string;
	text: string;
	label: string;
} => {
	switch (status) {
		case "PENDING":
			return {
				bg: "bg-yellow-500/10",
				text: "text-yellow-700",
				label: "قيد الانتظار",
			};
		case "IN_PROGRESS":
			return {
				bg: "bg-blue-500/10",
				text: "text-blue-700",
				label: "قيد التنفيذ",
			};
		case "IN_TRANSIT":
			return {
				bg: "bg-blue-500/10",
				text: "text-blue-700",
				label: "قيد التوصيل",
			};
		case "DELIVERY_REQUESTED":
			return {
				bg: "bg-amber-500/10",
				text: "text-amber-700",
				label: "بانتظار تأكيد التسليم",
			};
		case "DELAYED":
			return {
				bg: "bg-orange-500/10",
				text: "text-orange-700",
				label: "متأخرة",
			};
		case "DELIVERED":
			return {
				bg: "bg-green-500/10",
				text: "text-green-700",
				label: "تم التسليم",
			};
		case "CANCELLED":
			return {
				bg: "bg-gray-500/10",
				text: "text-gray-700",
				label: "ملغاة",
			};
		case "SUSPENDED":
			return {
				bg: "bg-gray-500/10",
				text: "text-gray-700",
				label: "موقوفة",
			};
		default:
			return { bg: "", text: "", label: "" };
	}
};

function DeliverButton({ shipmentId }: { shipmentId: string | undefined }) {
	return (
		<DeliveryRequestDialog shipmentId={shipmentId}>
			<Button
				size="sm"
				className="h-9 px-3 rounded-8"
				disabled={!shipmentId}
			>
				<PiCheckCircle className="text-lg" />
			</Button>
		</DeliveryRequestDialog>
	);
}

function ActiveShipments() {
	const { user } = useProps();
	const permissions = user?.permissions ?? [];
	const canLoadDriverAndTruckData =
		permissions.includes("view:drivers") &&
		permissions.includes("view:trucks");

	const { data } = useUserShipments(activeShipmentFilters);
	const { data: driversData } = useDrivers(canLoadDriverAndTruckData);
	const { data: trucksData } = useTrucks(canLoadDriverAndTruckData);
	const shipments: Shipment[] | [] = data?.data || [];
	const [selectedDriverId, setSelectedDriverId] = useState<string>("");
	const [selectedTruckId, setSelectedTruckId] = useState<string>("");
	const [activeShipmentId, setActiveShipmentId] = useState<
		string | undefined
	>();
	const [isAssignDialogOpen, setIsAssignDialogOpen] = useState(false);

	const drivers = useMemo(
		() =>
			canLoadDriverAndTruckData
				? ((driversData?.data.drivers || []) as Driver[])
				: [],
		[canLoadDriverAndTruckData, driversData],
	);
	const trucks = useMemo(
		() =>
			canLoadDriverAndTruckData
				? ((trucksData?.data || []) as Truck[])
				: [],
		[canLoadDriverAndTruckData, trucksData],
	);

	const isTransportation = user?.companyType === "TRANSPORTATION";
	const isManufacturer = user?.companyType === "MANUFACTURER";
	const canAssignShipment = isTransportation;
	const { mutate: assignShipment, isPending } =
		useAssignShipment(activeShipmentId);

	const handleAssign = () => {
		if (!activeShipmentId || !selectedDriverId || !selectedTruckId)
			return;

		assignShipment(
			{
				driverId: selectedDriverId,
				truckId: selectedTruckId,
			},
			{
				onSettled: () => {
					closeAssignDialog();
				},
			},
		);
	};

	const openAssignDialog = (shipmentId: string | undefined) => {
		setActiveShipmentId(shipmentId);
		setSelectedDriverId("");
		setSelectedTruckId("");
		setIsAssignDialogOpen(true);
	};

	const columns = useMemo<ColumnDef<Shipment, unknown>[]>(() => {
		const nextColumns: ColumnDef<Shipment, unknown>[] = [
			{
				accessorKey: "shipmentId",
				header: "رقم الشحنة",
				cell: ({ row }: CellContext<Shipment, unknown>) => (
					<span className="font-main font-medium text-(--primary-text)">
						{row.original.shipmentId}
					</span>
				),
			},
			{
				id: "route",
				header: "المسار",
				cell: ({ row }: CellContext<Shipment, unknown>) => (
					<div className="flex items-center gap-2 text-(--secondary-text)">
						<span>
							{row.original.origin.split("-")[0]}
						</span>
						<span className="text-(--tertiary-color)">
							←
						</span>
						<span>
							{
								row.original.destination.split(
									"-",
								)[0]
							}
						</span>
					</div>
				),
			},
			{
				accessorKey: "status",
				header: "الحالة",
				cell: ({ row }: CellContext<Shipment, unknown>) => {
					const statusColor = getStatusBadgeColor(
						row.original.status,
					);
					return (
						<span
							className={`text-sm px-3 py-1 rounded-full ${statusColor.bg} ${statusColor.text}`}
						>
							{statusColor.label}
						</span>
					);
				},
			},
			{
				accessorKey: "budgetType",
				header: "الميزانية",
				cell: ({ row }: CellContext<Shipment, unknown>) => (
					<span className="text-sm px-3 py-1 rounded-full bg-yellow-500/10 text-yellow-700">
						{row.original.budgetType ===
							"OPEN_BUDGET" && "مفتوحة"}
						{row.original.budgetType ===
							"LIMITED_BUDGET" && "محدودة"}
					</span>
				),
			},
			{
				accessorKey: "offerCount",
				header: "العروض",
				cell: ({ row }: CellContext<Shipment, unknown>) => (
					<div className="text-center font-main text-(--primary-text) font-medium">
						{row.original.offerCount || 0}
					</div>
				),
			},
		];

		if (isManufacturer) {
			nextColumns.push({
				id: "bestPrice",
				header: "أفضل سعر",
				cell: ({ row }: CellContext<Shipment, unknown>) => (
					<div className="text-right font-main font-bold text-(--primary-color)">
						{row.original.bestPrice || 0}
					</div>
				),
			});
		}

		if (isTransportation) {
			nextColumns.push({
				id: "acceptedPrice",
				header: "سعرك",
				cell: ({ row }: CellContext<Shipment, unknown>) => (
					<div className="text-right font-main font-bold text-(--primary-color)">
						{row.original.acceptedOffer?.price || 0} ر.س
					</div>
				),
			});
		}

		nextColumns.push(
			{
				accessorKey: "ETA",
				header: "وقت الحمولة",
				cell: ({ row }: CellContext<Shipment, unknown>) => (
					<div className="text-right font-main font-bold text-(--primary-color)">
						{row.original.ETA}
					</div>
				),
			},
			{
				id: "actions",
				header: "الإجراءات",
				cell: ({ row }: CellContext<Shipment, unknown>) => (
					<div className="flex items-center justify-start gap-2">
						{isTransportation &&
							row.original.status ===
								"IN_TRANSIT" && (
								<DeliverButton
									shipmentId={
										row.original.id
									}
								/>
							)}
						{canAssignShipment &&
							row.original.status ===
								"IN_PROGRESS" && (
								<Button
									size="sm"
									variant="outline"
									className="h-9 px-3 rounded-8"
									onClick={() =>
										openAssignDialog(
											row.original
												.id,
										)
									}
								>
									<PiTruck className="text-lg" />
								</Button>
							)}
						<Link
							to={{
								pathname: `/dashboard/shipments/${row.original.id}`,
							}}
						>
							<Button
								size="sm"
								variant="outline"
								className="h-9 px-3 rounded-8"
							>
								<PiEye className="text-lg" />
							</Button>
						</Link>
						<Button
							size="sm"
							className="h-9 px-3 rounded-8"
						>
							<PiMapPin className="text-lg" />
						</Button>
					</div>
				),
			},
		);

		return nextColumns;
	}, [isManufacturer, isTransportation, canAssignShipment]);

	const closeAssignDialog = () => {
		setIsAssignDialogOpen(false);
		setSelectedDriverId("");
		setSelectedTruckId("");
		setActiveShipmentId(undefined);
	};

	return (
		<div className="w-full h-full flex flex-col bg-(--secondary-color) rounded-20 p-6 border border-(--tertiary-color)/20 justify-between">
			<div className="flex items-center justify-between mb-6">
				<h2 className="font-main text-xl font-bold text-(--primary-text)">
					الشحنات النشطة
				</h2>
				<span className="text-sm font-main text-(--tertiary-color)">
					{shipments.length} شحنة
				</span>
			</div>

			{shipments.length === 0 ? (
				<div className="py-12 flex flex-col items-center justify-center">
					<div className="w-16 h-16 rounded-full bg-(--primary-color)/10 flex items-center justify-center mb-4">
						<PiMapPin className="text-3xl text-(--primary-color)" />
					</div>
					<p className="font-main text-(--tertiary-color) text-center">
						لا توجد شحنات نشطة حالياً
					</p>
				</div>
			) : (
				<ReusableDataTable
					data={shipments}
					columns={columns}
					pageSize={5}
					totalLabel="شحنة"
					getRowId={(shipment) =>
						shipment.id || shipment.shipmentId || ""
					}
					className="min-h-46"
				/>
			)}

			<div className="flex items-center justify-center pt-4">
				<Link to={{ pathname: "/dashboard/shipments" }}>
					<Button
						variant="outline"
						className="h-11 text-base"
					>
						عرض جميع الشحنات
					</Button>
				</Link>
			</div>

			<Can permissions={["view:drivers", "view:trucks"]}>
				<Dialog
					open={isAssignDialogOpen}
					onOpenChange={(open) =>
						open
							? setIsAssignDialogOpen(true)
							: closeAssignDialog()
					}
				>
					<DialogContent className="sm:max-w-md text-right">
						<DialogHeader>
							<DialogTitle>تعيين شحنة</DialogTitle>
							<DialogDescription>
								اختر سائقًا وشاحنة من حسابك
								الحالي لتعيين هذه الشحنة.
							</DialogDescription>
						</DialogHeader>

						<div className="space-y-4 py-2">
							<div className="flex flex-col space-y-1">
								<label className="font-main font-medium text-base text-(--primary-text)">
									السائق
								</label>
								<Select
									value={selectedDriverId}
									onValueChange={
										setSelectedDriverId
									}
								>
									<SelectTrigger
										className="w-full font-main font-medium text-sm text-(--primary-text) border border-(--tertiary-color) rounded-10"
										size="lg"
									>
										<SelectValue placeholder="اختر سائقًا" />
									</SelectTrigger>
									<SelectContent position="popper">
										{drivers.length >
										0 ? (
											drivers.map(
												(
													driver,
												) => (
													<SelectItem
														key={
															driver.id
														}
														value={
															driver.id
														}
													>
														{
															driver.first_name
														}{" "}
														{
															driver.last_name
														}
													</SelectItem>
												),
											)
										) : (
											<p className="px-2 py-1 text-sm text-(--tertiary-color)">
												لا توجد
												سائقين
												متاحين
											</p>
										)}
									</SelectContent>
								</Select>
							</div>

							<div className="flex flex-col space-y-1">
								<label className="text-base font-main font-medium text-(--primary-text)">
									الشاحنة
								</label>
								<Select
									value={selectedTruckId}
									onValueChange={
										setSelectedTruckId
									}
								>
									<SelectTrigger
										className="w-full font-main font-medium text-sm text-(--primary-text) border border-(--tertiary-color) rounded-10"
										size="lg"
									>
										<SelectValue placeholder="اختر شاحنة" />
									</SelectTrigger>
									<SelectContent position="popper">
										{trucks.length >
										0 ? (
											trucks.map(
												(
													truck,
												) => (
													<SelectItem
														key={
															truck.id
														}
														value={
															truck.id
														}
													>
														{
															truck.truck_num
														}{" "}
														-{" "}
														{
															truck.truck_type
														}
													</SelectItem>
												),
											)
										) : (
											<p className="px-2 py-1 text-sm text-(--tertiary-color)">
												لا توجد
												شاحنات
												متاحة
											</p>
										)}
									</SelectContent>
								</Select>
							</div>
						</div>

						<DialogFooter>
							<Button
								size="lg"
								variant="outline"
								onClick={closeAssignDialog}
							>
								إلغاء
							</Button>
							<Button
								onClick={handleAssign}
								disabled={
									!selectedDriverId ||
									!selectedTruckId ||
									isPending
								}
								size="lg"
							>
								{isPending
									? "جارِ التعيين..."
									: "تعيين"}
							</Button>
						</DialogFooter>
					</DialogContent>
				</Dialog>
			</Can>
		</div>
	);
}

export default ActiveShipments;
