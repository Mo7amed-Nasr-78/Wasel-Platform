import { Link } from "react-router-dom";
import { AlertCircle, Loader2, Plus } from "lucide-react";
import {
	PiArrowLeft,
	PiArrowsClockwise,
	PiCalendar,
	PiCheckCircle,
	PiMapPin,
	PiPackage,
	PiTag,
	PiTruck,
} from "react-icons/pi";
import { useUserShipments } from "@/api/hooks/user/useUserShipments";
import type { Shipment } from "@/shared/interfaces/Interfaces";

const statusConfig: Record<
	string,
	{ label: string; color: string; dot: string }
> = {
	PENDING: {
		label: "قيد الانتظار",
		color: "bg-amber-50 text-amber-800 ring-amber-200",
		dot: "bg-amber-500",
	},
	IN_PROGRESS: {
		label: "جارٍ التنفيذ",
		color: "bg-blue-50 text-blue-800 ring-blue-200",
		dot: "bg-blue-500",
	},
	IN_TRANSIT: {
		label: "في الطريق",
		color: "bg-indigo-50 text-indigo-800 ring-indigo-200",
		dot: "bg-indigo-500",
	},
	DELAYED: {
		label: "متأخرة",
		color: "bg-orange-50 text-orange-800 ring-orange-200",
		dot: "bg-orange-500",
	},
	DELIVERED: {
		label: "مكتملة",
		color: "bg-emerald-50 text-emerald-800 ring-emerald-200",
		dot: "bg-emerald-500",
	},
	CANCELLED: {
		label: "ملغاة",
		color: "bg-red-50 text-red-800 ring-red-200",
		dot: "bg-red-500",
	},
};

const budgetTypeLabel: Record<string, string> = {
	OPEN_BUDGET: "ميزانية مفتوحة",
	FIXED_BUDGET: "ميزانية محددة",
};

const paymentTypeLabel: Record<string, string> = {
	ON_DELIVER: "عند الاستلام",
	PREPAID: "مدفوع مسبقاً",
};

function formatDate(dateStr: string | Date | undefined) {
	if (!dateStr) return "غير محدد";

	const date = new Date(dateStr);
	if (Number.isNaN(date.getTime())) return "غير محدد";

	return date.toLocaleDateString("ar-EG", {
		day: "numeric",
		month: "short",
		year: "numeric",
	});
}

function ShipmentCard({ shipment }: { shipment: Shipment }) {
	const status = statusConfig[shipment.status ?? ""] ?? {
		label: shipment.status ?? "غير معروف",
		color: "bg-slate-50 text-slate-700 ring-slate-200",
		dot: "bg-slate-400",
	};
	const offerCount = shipment.offerCount ?? 0;
	const budgetLabel =
		budgetTypeLabel[shipment.budgetType] ?? shipment.budgetType;

	return (
		<Link
			to={`/shipments/${shipment.id}`}
			className="group flex h-full rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--primary-color) focus-visible:ring-offset-2"
		>
			<article className="flex h-full w-full flex-col rounded-2xl border border-(--tertiary-color)/30 bg-(--secondary-color) p-5 shadow-sm transition-all duration-200 group-hover:-translate-y-0.5 group-hover:border-(--primary-color)/35 group-hover:shadow-md sm:p-6">
				<div className="flex items-start justify-between gap-4">
					<div className="flex min-w-0 items-center gap-3">
						<div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-(--primary-color)/10 text-(--primary-color) transition-colors group-hover:bg-(--primary-color)/15">
							<PiPackage className="h-5 w-5" />
						</div>
						<div className="min-w-0">
							<p className="text-xs text-(--secondary-text)">
								رقم الشحنة
							</p>
							<p className="mt-0.5 truncate text-sm font-bold tracking-wide text-(--primary-text)">
								{shipment.shipmentId || "—"}
							</p>
						</div>
					</div>
					<div className="flex shrink-0 flex-col items-end gap-2">
						<span
							className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${status.color}`}
						>
							<span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />
							{status.label}
						</span>
						{offerCount > 0 && (
							<span className="rounded-full bg-(--primary-color)/8 px-2.5 py-1 text-[11px] font-medium text-(--primary-color)">
								عدد العروض: {offerCount}
							</span>
						)}
					</div>
				</div>

				<div className="my-5 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 rounded-xl border border-(--tertiary-color)/20 bg-(--bg-color)/50 p-4">
					<div className="min-w-0">
						<div className="mb-1 flex items-center gap-1.5 text-xs text-(--secondary-text)">
							<PiMapPin className="h-4 w-4 shrink-0 text-(--primary-color)" />
							<span>من</span>
						</div>
						<p className="truncate text-sm font-semibold text-(--primary-text)">
							{shipment.origin || "غير محدد"}
						</p>
					</div>
					<PiArrowLeft className="h-4 w-4 text-(--primary-color)" />
					<div className="min-w-0 text-left">
						<div className="mb-1 flex items-center justify-end gap-1.5 text-xs text-(--secondary-text)">
							<span>إلى</span>
							<PiMapPin className="h-4 w-4 shrink-0 text-emerald-600" />
						</div>
						<p className="truncate text-sm font-semibold text-(--primary-text)">
							{shipment.destination || "غير محدد"}
						</p>
					</div>
				</div>

				<div className="mb-5 flex flex-wrap gap-2">
					{shipment.goodsType && (
						<span className="inline-flex items-center gap-1.5 rounded-lg border border-(--tertiary-color)/25 bg-(--secondary-color) px-2.5 py-1.5 text-xs text-(--secondary-text)">
							<PiTruck className="h-3.5 w-3.5" />
							{shipment.goodsType}
						</span>
					)}
					{shipment.shipmentType && (
						<span className="inline-flex items-center gap-1.5 rounded-lg border border-(--tertiary-color)/25 bg-(--secondary-color) px-2.5 py-1.5 text-xs text-(--secondary-text)">
							<PiTag className="h-3.5 w-3.5" />
							{shipment.shipmentType}
						</span>
					)}
					{shipment.weight && (
						<span className="rounded-lg border border-(--tertiary-color)/25 bg-(--secondary-color) px-2.5 py-1.5 text-xs text-(--secondary-text)">
							{shipment.weight} طن
						</span>
					)}
					{shipment.distance && (
						<span className="rounded-lg border border-(--tertiary-color)/25 bg-(--secondary-color) px-2.5 py-1.5 text-xs text-(--secondary-text)">
							{shipment.distance}
						</span>
					)}
				</div>

				<div className="mt-auto flex flex-wrap items-end justify-between gap-4 border-t border-(--tertiary-color)/25 pt-4">
					<div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-(--secondary-text)">
						<span className="inline-flex items-center gap-1.5">
							<PiCalendar className="h-4 w-4 shrink-0 text-(--primary-color)" />
							{formatDate(shipment.pickupAt)}
						</span>
						<span className="inline-flex items-center gap-1.5">
							<PiArrowLeft className="h-3.5 w-3.5" />
							{formatDate(shipment.deliveryAt)}
						</span>
					</div>

					<div className="text-right">
						{shipment.bestPrice ? (
							<p className="text-sm font-bold text-(--primary-color)">
								{Number(shipment.bestPrice).toLocaleString("ar-EG")} ج.م
							</p>
						) : (
							<p className="text-sm font-semibold text-(--primary-text)">
								{budgetLabel}
							</p>
						)}
						{shipment.paymentType && (
							<p className="mt-0.5 text-[11px] text-(--secondary-text)">
								{paymentTypeLabel[shipment.paymentType] ??
									shipment.paymentType}
							</p>
						)}
					</div>
				</div>
			</article>
		</Link>
	);
}

function ProfileShipments() {
	const { data, isLoading, isError, error } = useUserShipments();
	const shipments: Shipment[] = Array.isArray(data?.data) ? data.data : [];
	const activeCount = shipments.filter((shipment) =>
		["PENDING", "IN_PROGRESS", "IN_TRANSIT", "DELAYED"].includes(
			shipment.status ?? "",
		),
	).length;
	const deliveredCount = shipments.filter(
		(shipment) => shipment.status === "DELIVERED",
	).length;

	return (
		<div className="space-y-6">
			<header className="flex flex-col gap-4 rounded-2xl border border-(--tertiary-color)/30 bg-(--secondary-color) p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6">
				<div className="flex items-start gap-3">
					<div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-(--primary-color)/10 text-(--primary-color)">
						<PiPackage className="h-6 w-6" />
					</div>
					<div>
						<h2 className="text-xl font-bold text-(--primary-text)">
							شحناتك
						</h2>
						<p className="mt-1 text-sm text-(--secondary-text)">
							تابع تفاصيل الشحنات وحالتها من مكان واحد.
						</p>
					</div>
				</div>
				<Link
					to="/newShipment"
					className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-(--primary-color) px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--primary-color) focus-visible:ring-offset-2"
				>
					<Plus className="h-4 w-4" />
					إضافة شحنة
				</Link>
			</header>

			{!isLoading && !isError && shipments.length > 0 && (
				<section
					aria-label="ملخص الشحنات"
					className="grid gap-3 sm:grid-cols-3"
				>
					{[
						{
							label: "إجمالي الشحنات",
							value: shipments.length,
							icon: PiPackage,
							color: "bg-blue-50 text-blue-700",
						},
						{
							label: "شحنات نشطة",
							value: activeCount,
							icon: PiArrowsClockwise,
							color: "bg-amber-50 text-amber-700",
						},
						{
							label: "شحنات مكتملة",
							value: deliveredCount,
							icon: PiCheckCircle,
							color: "bg-emerald-50 text-emerald-700",
						},
					].map((item) => (
						<div
							key={item.label}
							className="flex items-center justify-between gap-3 rounded-2xl border border-(--tertiary-color)/25 bg-(--secondary-color) px-4 py-3.5 shadow-sm"
						>
							<div>
								<p className="text-xs font-medium text-(--secondary-text)">
									{item.label}
								</p>
								<p className="mt-1 text-xl font-bold tabular-nums text-(--primary-text)">
									{item.value}
								</p>
							</div>
							<span
								className={`flex h-10 w-10 items-center justify-center rounded-xl ${item.color}`}
							>
								<item.icon className="h-5 w-5" />
							</span>
						</div>
					))}
				</section>
			)}

			{isLoading && (
				<div className="flex flex-col items-center justify-center rounded-2xl border border-(--tertiary-color)/25 bg-(--secondary-color) py-16">
					<Loader2 className="h-8 w-8 animate-spin text-(--primary-color)" />
					<p className="mt-3 text-sm text-(--secondary-text)">
						جارٍ تحميل الشحنات…
					</p>
				</div>
			)}

			{isError && (
				<div
					role="alert"
					className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center"
				>
					<AlertCircle className="mx-auto h-8 w-8 text-red-500" />
					<p className="mt-2 text-sm font-semibold text-red-700">
						حدث خطأ أثناء تحميل الشحنات
					</p>
					{error instanceof Error && (
						<p className="mt-1 text-xs text-red-600">{error.message}</p>
					)}
				</div>
			)}

			{!isLoading && !isError && shipments.length > 0 && (
				<section
					aria-label="قائمة الشحنات"
					className="grid gap-4 lg:grid-cols-2"
				>
					{shipments.map((shipment) => (
						<ShipmentCard
							key={shipment.id}
							shipment={shipment}
						/>
					))}
				</section>
			)}

			{!isLoading && !isError && shipments.length === 0 && (
				<div className="rounded-2xl border border-dashed border-(--tertiary-color)/50 bg-(--secondary-color) px-6 py-14 text-center shadow-sm sm:py-16">
					<div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-(--primary-color)/10 text-(--primary-color)">
						<PiPackage className="h-8 w-8" />
					</div>
					<h3 className="mt-5 text-lg font-bold text-(--primary-text)">
						لا توجد شحنات حتى الآن
					</h3>
					<p className="mx-auto mt-2 max-w-md text-sm leading-6 text-(--secondary-text)">
						أنشئ أول شحنة لك لتبدأ في تنظيم تفاصيل النقل ومتابعة العروض.
					</p>
					<Link
						to="/newShipment"
						className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-(--primary-color) px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--primary-color) focus-visible:ring-offset-2"
					>
						<Plus className="h-4 w-4" />
						إنشاء شحنة جديدة
					</Link>
				</div>
			)}
		</div>
	);
}

export default ProfileShipments;
