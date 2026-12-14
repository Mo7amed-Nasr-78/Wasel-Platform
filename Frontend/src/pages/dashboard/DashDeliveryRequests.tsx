import { useMemo, useState, type FormEvent } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { PiCheckCircle, PiWarningCircle, PiXCircle } from "react-icons/pi";
import { isAxiosError } from "axios";
import toast from "react-hot-toast";
import { usePendingDeliveryRequests } from "@/api/hooks/delivery-requests/usePendingDeliveryRequests";
import { useConfirmDeliveryRequest } from "@/api/hooks/delivery-requests/useConfirmDeliveryRequest";
import { useRejectDeliveryRequest } from "@/api/hooks/delivery-requests/useRejectDeliveryRequest";
import type { DeliveryRequest } from "@/api/services/delivery-requests.service";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import Loader from "@/components/Loader";
import DashHeader from "./components/DashHeader";
import ConfirmationDialog from "./components/ConfirmationDialog";
import { ReusableDataTable } from "./components/ReusableDataTable";

function formatDate(value: string | null) {
	if (!value) return "-";
	const date = new Date(value);
	if (Number.isNaN(date.getTime())) return "-";

	return date.toLocaleString("ar-EG", {
		year: "numeric",
		month: "short",
		day: "numeric",
		hour: "2-digit",
		minute: "2-digit",
	});
}

function DeliveryRequestActions({ requestId }: { requestId: string }) {
	const [isConfirmDialogOpen, setIsConfirmDialogOpen] = useState(false);
	const [isRejectDialogOpen, setIsRejectDialogOpen] = useState(false);
	const [rejectReason, setRejectReason] = useState("");
	const { mutate: confirmRequest, isLoading: isConfirming } =
		useConfirmDeliveryRequest();
	const { mutate: rejectRequest, isLoading: isRejecting } =
		useRejectDeliveryRequest();

	const submitRejection = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		const reason = rejectReason.trim();
		if (!reason) {
			toast.error("سبب الرفض مطلوب");
			return;
		}
		if (reason.length > 2000) {
			toast.error("يجب ألا يتجاوز سبب الرفض 2000 حرف");
			return;
		}

		rejectRequest(
			{ requestId, payload: { rejectReason: reason } },
			{
				onSuccess: () => {
					setIsRejectDialogOpen(false);
					setRejectReason("");
				},
			},
		);
	};

	const handleRejectDialogChange = (open: boolean) => {
		if (isRejecting && !open) return;
		setIsRejectDialogOpen(open);
		if (!open) setRejectReason("");
	};

	return (
		<div className="flex items-center gap-2">
			<Button
				type="button"
				size="sm"
				onClick={() => setIsConfirmDialogOpen(true)}
				disabled={isConfirming || isRejecting}
				className="whitespace-nowrap"
			>
				<PiCheckCircle />
				تأكيد
			</Button>
			<Button
				type="button"
				size="sm"
				variant="outline"
				onClick={() => setIsRejectDialogOpen(true)}
				disabled={isConfirming || isRejecting}
				className="whitespace-nowrap text-red-600"
			>
				<PiXCircle />
				رفض
			</Button>

			<ConfirmationDialog
				isOpen={isConfirmDialogOpen}
				onClose={() => setIsConfirmDialogOpen(false)}
				onConfirm={() =>
					confirmRequest(requestId, {
						onSuccess: () => setIsConfirmDialogOpen(false),
					})
				}
				title="تأكيد تسليم الشحنة"
				description="هل تؤكد استلام الشحنة؟ سيتم نقل المبلغ المتفق عليه إلى رصيد شركة النقل المعلق."
				confirmLabel="تأكيد التسليم"
				loadingLabel="جارٍ التأكيد..."
				isLoading={isConfirming}
			/>

			<Dialog
				open={isRejectDialogOpen}
				onOpenChange={handleRejectDialogChange}
			>
				<DialogContent dir="rtl">
					<DialogHeader>
						<DialogTitle>رفض طلب التسليم</DialogTitle>
						<DialogDescription>
							اكتب سبب رفض الطلب. سيتمكن السائق من إعادة
							إرسال الطلب بعد ذلك.
						</DialogDescription>
					</DialogHeader>

					<form onSubmit={submitRejection} className="space-y-4">
						<div className="space-y-2">
							<label
								htmlFor={`reject-reason-${requestId}`}
								className="font-main text-sm font-medium text-(--primary-text)"
							>
								سبب الرفض
							</label>
							<textarea
								id={`reject-reason-${requestId}`}
								value={rejectReason}
								onChange={(event) =>
									setRejectReason(
										event.target.value,
									)
								}
								maxLength={2000}
								required
								rows={4}
								className="w-full resize-y rounded-md border border-(--tertiary-color) bg-transparent px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-(--primary-color)"
							/>
							<p className="text-xs text-(--secondary-text)">
								{rejectReason.length}/2000
							</p>
						</div>

						<DialogFooter className="gap-2">
							<Button
								type="button"
								variant="outline"
								onClick={() =>
									handleRejectDialogChange(false)
								}
								disabled={isRejecting}
							>
								إلغاء
							</Button>
							<Button
								type="submit"
								variant="destructive"
								disabled={
									isRejecting ||
									!rejectReason.trim()
								}
							>
								{isRejecting
									? "جارٍ الرفض..."
									: "رفض الطلب"}
							</Button>
						</DialogFooter>
					</form>
				</DialogContent>
			</Dialog>
		</div>
	);
}

function DashDeliveryRequests() {
	const { data, isLoading, error } = usePendingDeliveryRequests();
	const requests: DeliveryRequest[] = data?.data ?? [];

	const columns = useMemo<ColumnDef<DeliveryRequest, unknown>[]>(
		() => [
			{
				id: "shipment",
				header: "رقم الشحنة",
				cell: ({ row }) => (
					<span className="font-medium">
						{row.original.shipment.shipmentId}
					</span>
				),
			},
			{
				id: "driver",
				header: "السائق",
				cell: ({ row }) => (
					<div>
						<p>
							{row.original.driver.first_name}{" "}
							{row.original.driver.last_name}
						</p>
						<p className="mt-1 text-xs text-(--secondary-text)">
							{row.original.driver.driverId}
						</p>
					</div>
				),
			},
			{
				id: "route",
				header: "المسار",
				cell: ({ row }) => (
					<div className="min-w-52">
						<p>{row.original.shipment.origin}</p>
						<p className="mt-1 text-(--secondary-text)">
							{row.original.shipment.destination}
						</p>
					</div>
				),
			},
			{
				accessorKey: "requestedAt",
				header: "تاريخ الطلب",
				cell: ({ row }) => formatDate(row.original.requestedAt),
			},
			{
				id: "deliveryAt",
				header: "موعد التسليم",
				cell: ({ row }) =>
					formatDate(row.original.shipment.deliveryAt),
			},
			{
				id: "details",
				header: "التفاصيل",
				cell: ({ row }) => (
					<div className="max-w-56 space-y-1">
						<p className="break-words">
							{row.original.note || "-"}
						</p>
						{row.original.proofUrl && (
							<a
								href={row.original.proofUrl}
								target="_blank"
								rel="noreferrer"
								className="text-sm text-(--primary-color) underline"
							>
								عرض الإثبات
							</a>
						)}
					</div>
				),
			},
			{
				id: "actions",
				header: "الإجراءات",
				cell: ({ row }) => (
					<DeliveryRequestActions
						requestId={row.original.id}
					/>
				),
			},
		],
		[],
	);

	if (isLoading) {
		return (
			<div className="flex h-full items-center justify-center">
				<Loader />
			</div>
		);
	}

	if (error) {
		const message = isAxiosError(error)
			? error.response?.data?.message
			: undefined;
		return (
			<div className="flex h-full flex-col items-center justify-center gap-3">
				<PiWarningCircle className="text-4xl text-red-500" />
				<p className="font-main text-lg text-red-500">
					{typeof message === "string" && message
						? message
						: "حدث خطأ أثناء تحميل طلبات التسليم"}
				</p>
			</div>
		);
	}

	return (
		<div className="flex h-full w-full flex-col">
			<DashHeader title="طلبات تأكيد التسليم" />
			{requests.length === 0 ? (
				<div className="flex min-h-0 flex-1 items-center justify-center rounded-2xl border border-dashed border-(--tertiary-color)/40 bg-(--secondary-color) p-8 text-center font-main text-(--secondary-text)">
					لا توجد طلبات تسليم معلقة
				</div>
			) : (
				<ReusableDataTable
					data={requests}
					columns={columns}
					getRowId={(request) => request.id}
					totalLabel="طلب"
					className="min-h-0"
				/>
			)}
		</div>
	);
}

export default DashDeliveryRequests;
