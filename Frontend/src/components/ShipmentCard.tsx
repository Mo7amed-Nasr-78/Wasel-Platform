import { Link } from "react-router-dom";
import dayjs from "dayjs";
import "dayjs/locale/ar";
import {
	PiArrowLeft,
	PiCalendarBlank,
	PiChatDots,
	PiClock,
	PiLightning,
	PiMapPin,
	PiPackage,
	PiTag,
	PiTruck,
} from "react-icons/pi";
import type { Shipment } from "@/shared/interfaces/Interfaces";
import ImagesCarousel from "./ImagesCarousel";

const statusConfig: Record<string, { label: string; className: string }> = {
	PENDING: {
		label: "قيد الانتظار",
		className: "bg-amber-50 text-amber-800 ring-amber-200",
	},
	IN_PROGRESS: {
		label: "جارٍ التنفيذ",
		className: "bg-blue-50 text-blue-800 ring-blue-200",
	},
	IN_TRANSIT: {
		label: "في الطريق",
		className: "bg-indigo-50 text-indigo-800 ring-indigo-200",
	},
	DELAYED: {
		label: "متأخرة",
		className: "bg-orange-50 text-orange-800 ring-orange-200",
	},
	DELIVERED: {
		label: "مكتملة",
		className: "bg-emerald-50 text-emerald-800 ring-emerald-200",
	},
	CANCELLED: {
		label: "ملغاة",
		className: "bg-red-50 text-red-800 ring-red-200",
	},
	SUSPENDED: {
		label: "معلقة",
		className: "bg-slate-100 text-slate-700 ring-slate-200",
	},
};

const paymentMethodLabels: Record<string, string> = {
	ON_DELIVER: "الدفع عند التسليم",
	PREPAID: "مدفوع مسبقاً",
	ONLINE: "دفع إلكتروني",
};

function formatDate(value: Date | undefined) {
	if (!value || !dayjs(value).isValid()) return "غير محدد";

	return dayjs(value).locale("ar").format("DD MMM YYYY");
}

function getLocation(value: string) {
	const [city, ...region] = value.split(" - ");

	return {
		city: city.trim(),
		region: region.join(" - ").trim(),
	};
}

function ShipmentCard({ shipment }: { shipment: Shipment }) {
	const images =
		shipment.attachments?.filter(
			(attachment) => attachment.attachmentType === "Image",
		) ?? [];
	const status = statusConfig[shipment.status ?? ""] ?? {
		label: shipment.status ?? "غير معروف",
		className: "bg-slate-100 text-slate-700 ring-slate-200",
	};
	const origin = getLocation(shipment.origin);
	const destination = getLocation(shipment.destination);
	const distance = Number(shipment.distance);
	const hasDistance = Number.isFinite(distance) && distance > 0;
	const budgetLabel =
		shipment.budgetType === "OPEN_BUDGET"
			? "ميزانية مفتوحة"
			: shipment.suggestedBudget !== undefined &&
				  shipment.suggestedBudget !== null
				? `${Number(shipment.suggestedBudget).toLocaleString("ar-SA")} ر.س`
				: "ميزانية محددة";

	return (
		<article className="col-span-12 flex flex-col overflow-hidden rounded-2xl border border-(--tertiary-color)/20 bg-(--secondary-color) shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-(--primary-color)/35 hover:shadow-lg sm:col-span-6 2xl:col-span-4">
			<div className="relative h-44 shrink-0 overflow-hidden bg-(--primary-color)/5">
				{images.length > 0 ? (
					<ImagesCarousel>
						{images.map((image, index) => (
							<img
								key={`${image.url}-${index}`}
								src={image.url}
								alt={`${shipment.shipmentId ?? "الحمولة"} - صورة ${index + 1}`}
								className="h-44 w-full object-cover"
								loading="lazy"
							/>
						))}
					</ImagesCarousel>
				) : (
					<div className="flex h-full items-center justify-center bg-gradient-to-br from-(--primary-color)/10 via-(--secondary-color) to-(--tertiary-color)/10">
						<div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-(--secondary-color)/80 text-(--primary-color) shadow-sm">
							<PiPackage className="text-3xl" />
						</div>
					</div>
				)}

				<div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/60 to-transparent" />
				<div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
					{shipment.urgent && (
						<span className="inline-flex items-center gap-1 rounded-full bg-red-500 px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm">
							<PiLightning className="text-sm" />
							عاجلة
						</span>
					)}
					<span
						className={`ms-auto inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold shadow-sm ring-1 ring-inset ${status.className}`}
					>
						<span className="h-1.5 w-1.5 rounded-full bg-current" />
						{status.label}
					</span>
				</div>
				<div className="absolute inset-x-4 bottom-3 flex items-end justify-between gap-3 text-white">
					<div className="min-w-0">
						<p className="font-main text-[10px] text-white/75">
							رقم الحمولة
						</p>
						<p className="truncate font-main text-sm font-bold tracking-wide">
							{shipment.shipmentId ?? "—"}
						</p>
					</div>
					{shipment.company?.companyName && (
						<p className="max-w-[45%] truncate text-left font-main text-xs text-white/85">
							{shipment.company.companyName}
						</p>
					)}
				</div>
			</div>

			<div className="flex flex-1 flex-col p-4">
				<div className="flex items-center justify-between gap-3">
					<div className="flex min-w-0 items-center gap-2 text-sm font-semibold text-(--primary-text)">
						<PiMapPin className="shrink-0 text-(--primary-color)" />
						<span className="truncate">{origin.city}</span>
						<PiArrowLeft className="shrink-0 text-(--tertiary-color)" />
						<span className="truncate">{destination.city}</span>
					</div>
					{shipment.ETA && (
						<span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-(--primary-color)/8 px-2 py-1 font-main text-[11px] font-medium text-(--primary-color)">
							<PiClock />
							{shipment.ETA}
						</span>
					)}
				</div>
				<div className="mt-1 flex justify-between gap-3 ps-6 font-main text-[10px] text-(--secondary-text)">
					<span className="truncate">{origin.region || "\u00a0"}</span>
					<span className="truncate text-left">
						{destination.region || "\u00a0"}
					</span>
				</div>

				<div className="mt-3 flex flex-wrap gap-1.5">
					{shipment.shipmentType && (
						<span className="inline-flex items-center gap-1 rounded-lg border border-(--tertiary-color)/15 bg-(--bg-color)/40 px-2 py-1 font-main text-[11px] text-(--secondary-text)">
							<PiTag className="text-(--primary-color)" />
							{shipment.shipmentType}
						</span>
					)}
					{shipment.goodsType && (
						<span className="inline-flex items-center gap-1 rounded-lg border border-(--tertiary-color)/15 bg-(--bg-color)/40 px-2 py-1 font-main text-[11px] text-(--secondary-text)">
							<PiTruck className="text-(--primary-color)" />
							{shipment.goodsType}
						</span>
					)}
					{shipment.packaging && (
						<span className="inline-flex items-center gap-1 rounded-lg border border-(--tertiary-color)/15 bg-(--bg-color)/40 px-2 py-1 font-main text-[11px] text-(--secondary-text)">
							<PiPackage className="text-(--primary-color)" />
							{shipment.packaging}
						</span>
					)}
				</div>

				<div className="mt-3 grid grid-cols-3 gap-2">
					<div className="rounded-xl bg-(--bg-color)/45 px-2.5 py-2">
						<p className="font-main text-[10px] text-(--secondary-text)">
							الوزن
						</p>
						<p className="mt-0.5 truncate font-main text-sm font-bold text-(--primary-text)">
							{shipment.weight !== undefined &&
							shipment.weight !== null
								? `${shipment.weight} طن`
								: "—"}
						</p>
					</div>
					<div className="rounded-xl bg-(--bg-color)/45 px-2.5 py-2">
						<p className="font-main text-[10px] text-(--secondary-text)">
							المسافة
						</p>
						<p className="mt-0.5 truncate font-main text-sm font-bold text-(--primary-text)">
							{hasDistance
								? `${distance.toLocaleString("ar-SA", {
										maximumFractionDigits: 1,
									})} كم`
								: "—"}
						</p>
					</div>
					<div className="rounded-xl bg-(--bg-color)/45 px-2.5 py-2">
						<p className="font-main text-[10px] text-(--secondary-text)">
							العروض
						</p>
						<p className="mt-0.5 flex items-center gap-1 font-main text-sm font-bold text-(--primary-text)">
							<PiChatDots className="text-(--primary-color)" />
							{shipment.offerCount ?? 0}
						</p>
					</div>
				</div>

				<div className="mt-3 flex items-center justify-between gap-3 border-t border-(--tertiary-color)/15 pt-3">
					<div className="min-w-0">
						<p className="font-main text-[10px] text-(--secondary-text)">
							التحميل ← التسليم
						</p>
						<p className="mt-1 flex items-center gap-1 truncate font-main text-[11px] font-medium text-(--primary-text)">
							<PiCalendarBlank className="shrink-0 text-(--primary-color)" />
							{formatDate(shipment.pickupAt)}
							<span className="text-(--tertiary-color)">←</span>
							{formatDate(shipment.deliveryAt)}
						</p>
					</div>
					<div className="shrink-0 text-left">
						<p className="font-main text-[10px] text-(--secondary-text)">
							الميزانية
						</p>
						<p className="mt-1 truncate font-main text-xs font-bold text-(--primary-color)">
							{budgetLabel}
						</p>
						{shipment.paymentType && (
							<p className="mt-0.5 font-main text-[10px] text-(--secondary-text)">
								{paymentMethodLabels[shipment.paymentType] ??
									shipment.paymentType}
							</p>
						)}
					</div>
				</div>

				<Link
					to={`/shipments/${shipment.id}`}
					className="mt-3 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-(--primary-color) px-4 font-main text-sm font-semibold text-white transition-colors hover:bg-(--primary-color)/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--primary-color) focus-visible:ring-offset-2"
				>
					عرض تفاصيل الحمولة
					<PiArrowLeft />
				</Link>
			</div>
		</article>
	);
}

export default ShipmentCard;
