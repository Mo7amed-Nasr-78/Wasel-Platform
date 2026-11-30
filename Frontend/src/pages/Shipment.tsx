import { useState } from "react";
import type { ChangeEvent, MouseEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import dayjs from "dayjs";
import "dayjs/locale/ar";
import toast from "react-hot-toast";
import {
	PiArrowLeft,
	PiCalendarBlank,
	PiCheckCircle,
	PiDownloadSimple,
	PiFileText,
	PiFlag,
	PiFrameCorners,
	PiMapPin,
	PiPackage,
	PiShippingContainer,
	PiTag,
	PiTrash,
	PiTruck,
	PiTruckTrailer,
	PiUser,
	PiVectorThree,
} from "react-icons/pi";
import { useCreateOffer } from "@/api/hooks/offers/useCreateOffer";
import { useDeleteShipment } from "@/api/hooks/shipments/useDeleteShipment";
import { useShipment } from "@/api/hooks/shipments/useShipment";
import Can from "@/components/Can";
import Main from "@/components/Main";
import { useProps } from "@/components/PropsProvider";
import ShipmentMap from "@/components/ShipmentMap";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogTrigger,
} from "@/components/ui/dialog";
import Loader from "@/components/Loader";
import { Spinner } from "@/components/ui/spinner";
import DeleteConfirmationDialog from "@/pages/dashboard/components/DeleteConfirmationDialog";
import type {
	Attachment,
	Offer,
	Shipment,
	ShipmentAttachment,
} from "@/shared/interfaces/Interfaces";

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

function formatDate(value: Date | string | undefined) {
	if (!value || !dayjs(value).isValid()) return "غير محدد";

	return dayjs(value).locale("ar").format("DD MMMM YYYY");
}

function formatDistance(value: number | string | undefined) {
	const distance = Number(value);
	return Number.isFinite(distance) && distance > 0
		? `${distance.toLocaleString("ar-SA", { maximumFractionDigits: 1 })} كم`
		: "غير محددة";
}

function getLocationParts(location: string) {
	const [city, ...region] = location.split(/\s*-\s*/);
	return { city: city?.trim() || location, region: region.join(" - ") };
}

function Shipment() {
	const { t } = useTranslation();
	const { id: shipmentId } = useParams();
	const navigate = useNavigate();
	const { user } = useProps();
	const { data, isLoading: isShipmentLoading } = useShipment(shipmentId);
	const { mutate: createOffer, isPending: isOfferPending } = useCreateOffer(
		shipmentId,
	);
	const { mutate: deleteShipment, isPending: isDeleting } =
		useDeleteShipment();
	const [offer, setOffer] = useState<Offer>({
		price: "",
		proposal: "",
	});
	const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

	if (isShipmentLoading) {
		return (
			<Main>
				<div className="flex min-h-[60vh] items-center justify-center">
					<Loader />
				</div>
			</Main>
		);
	}

	const shipment = data?.data as Shipment | undefined;

	if (!shipment) {
		return (
			<Main>
				<section className="container mx-auto flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4 pt-24 text-center">
					<div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-(--primary-color)/10 text-(--primary-color)">
						<PiPackage className="text-3xl" />
					</div>
					<div>
						<h1 className="font-main text-xl font-bold text-(--primary-text)">
							تعذر العثور على الحمولة
						</h1>
						<p className="mt-1 font-main text-base text-(--secondary-text)">
							قد تكون الحمولة قد حُذفت أو أن الرابط غير صحيح.
						</p>
					</div>
					<Link to="/shipments">
						<Button variant="outline" className="font-main">
							العودة إلى الحمولات
						</Button>
					</Link>
				</section>
			</Main>
		);
	}

	const profile = data?.data?.profile;
	const attachments: ShipmentAttachment[] = (
		data?.data?.attachments ?? []
	) as ShipmentAttachment[];
	const shipmentImgs = attachments.filter(
		(attachment: Attachment) => attachment.attachmentType === "Image",
	);
	const shipmentFiles = attachments.filter(
		(attachment: Attachment) => attachment.attachmentType === "File",
	);
	const status = statusConfig[shipment.status ?? ""] ?? {
		label: shipment.status ?? "غير معروف",
		className: "bg-slate-100 text-slate-700 ring-slate-200",
	};
	const origin = getLocationParts(shipment.origin);
	const destination = getLocationParts(shipment.destination);
	const ownerName =
		[profile?.first_name, profile?.last_name]
			.filter(Boolean)
			.join(" ") ||
		shipment.company?.companyName ||
		profile?.username ||
		"صاحب الحمولة";
	const requirements = [
		shipment.noFriday ? "لا يتم التحميل يوم الجمعة" : null,
		shipment.twoDrivers ? "مطلوب سائقان" : null,
		shipment.stacking ? "الحمولة قابلة للتكديس" : null,
		shipment.additionalInsurance ? "تأمين إضافي مطلوب" : null,
	].filter((requirement): requirement is string => requirement !== null);
	const suggestedBudget =
		shipment.suggestedBudget !== undefined &&
		shipment.suggestedBudget !== null
			? Number(shipment.suggestedBudget).toLocaleString("ar-SA")
			: null;

	const handleOfferSubmit = (event: MouseEvent<HTMLButtonElement>) => {
		event.preventDefault();

		if (!Number.isFinite(Number(offer.price)) || Number(offer.price) <= 0) {
			toast.error(t("أدخل سعرك أولاً"));
			return;
		}

		createOffer(undefined, {
			onSuccess: () => setOffer({ price: "", proposal: "" }),
		});
	};

	const handleDeleteShipment = () => {
		const shipmentIdToDelete = shipment.id || shipmentId;
		if (!shipmentIdToDelete) return;

		deleteShipment(shipmentIdToDelete, {
			onSuccess: () => {
				setIsDeleteDialogOpen(false);
				navigate("/shipments");
			},
			onSettled: () => setIsDeleteDialogOpen(false),
		});
	};

	const updateOfferField = (
		event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
	) => {
		const { name, value } = event.target;
		setOffer((current) => ({
			...current,
			[name]: name === "price" && value !== "" ? Number(value) : value,
		}));
	};

	return (
		<Main>
			<section className="container mx-auto mb-24 min-h-screen px-4 pt-28 sm:px-0">
				<div className="mb-5 flex flex-wrap items-center justify-between gap-4">
					<div className="min-w-0">
						<Link
							to="/shipments"
							className="mb-3 inline-flex items-center gap-1.5 font-main text-base text-(--secondary-text) transition-colors hover:text-(--primary-color)"
						>
							<PiArrowLeft />
							العودة إلى الحمولات
						</Link>
						<div className="flex flex-wrap items-center gap-3">
							<h1 className="font-main text-2xl font-bold text-(--primary-text) sm:text-3xl">
								{shipment.shipmentId}
							</h1>
							<span
								className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold ring-1 ring-inset ${status.className}`}
							>
								<span className="h-1.5 w-1.5 rounded-full bg-current" />
								{status.label}
							</span>
							{shipment.urgent && (
								<span className="inline-flex items-center rounded-full bg-red-50 px-3 py-1 font-main text-sm font-semibold text-red-700 ring-1 ring-inset ring-red-200">
									عاجلة
								</span>
							)}
						</div>
						<p className="mt-1 font-main text-base text-(--secondary-text)">
							تفاصيل المسار والمواصفات والعروض الخاصة بهذه الحمولة
						</p>
					</div>
					{user?.id === shipment.company?.userId && (
						<Can permissions={["delete:shipments"]}>
							<Button
								variant="destructive"
								onClick={() => setIsDeleteDialogOpen(true)}
								disabled={isDeleting}
								className="gap-2 font-main"
							>
								<PiTrash />
								{isDeleting ? "جارٍ الحذف..." : "حذف الحمولة"}
							</Button>
						</Can>
					)}
				</div>

				<DeleteConfirmationDialog
					isOpen={isDeleteDialogOpen}
					onClose={() => setIsDeleteDialogOpen(false)}
					onConfirm={handleDeleteShipment}
					title="حذف الحمولة"
					description={`هل أنت متأكد من رغبتك في حذف الحمولة ${shipment.shipmentId || "هذه الحمولة"}؟ هذا الإجراء لا يمكن التراجع عنه.`}
					isLoading={isDeleting}
				/>

				<div className="grid grid-cols-12 items-start gap-5">
					<main className="col-span-12 flex min-w-0 flex-col gap-5 xl:col-span-8">
						<section className="overflow-hidden rounded-2xl border border-(--tertiary-color)/20 bg-(--secondary-color) shadow-sm">
							<div className="border-b border-(--tertiary-color)/15 px-5 py-4">
								<div className="flex items-center gap-2">
									<div className="flex h-9 w-9 items-center justify-center rounded-xl bg-(--primary-color)/10 text-(--primary-color)">
										<PiTruckTrailer className="text-xl" />
									</div>
									<div>
										<h2 className="font-main text-base font-bold text-(--primary-text)">
											مسار الرحلة
										</h2>
										<p className="font-main text-sm text-(--secondary-text)">
											من نقطة التحميل إلى وجهة التسليم
										</p>
									</div>
								</div>
							</div>

							<div className="grid grid-cols-1 gap-5 p-5 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
								<div className="flex min-w-0 items-start gap-3">
									<div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600">
										<PiFlag className="text-xl" />
									</div>
									<div className="min-w-0">
										<p className="font-main text-sm text-(--secondary-text)">
											نقطة الانطلاق
										</p>
										<h3 className="truncate font-main text-lg font-bold text-(--primary-text)">
											{origin.city}
										</h3>
										<p className="truncate font-main text-base text-(--secondary-text)">
											{origin.region || shipment.origin}
										</p>
										<p className="mt-2 inline-flex items-center gap-1.5 font-main text-sm text-(--secondary-text)">
											<PiCalendarBlank className="text-(--primary-color)" />
											{formatDate(shipment.pickupAt)}
										</p>
									</div>
								</div>

								<div className="flex items-center justify-center gap-2 text-(--primary-color)">
									<span className="hidden h-px w-8 bg-(--tertiary-color)/40 sm:block" />
									<div className="flex flex-col items-center gap-1 rounded-xl bg-(--primary-color)/5 px-3 py-2">
										<PiTruck className="text-xl" />
										<span className="whitespace-nowrap font-main text-sm font-semibold">
											{formatDistance(shipment.distance)}
										</span>
										{shipment.ETA && (
											<span className="whitespace-nowrap font-main text-sm text-(--secondary-text)">
												{shipment.ETA}
											</span>
										)}
									</div>
									<span className="hidden h-px w-8 bg-(--tertiary-color)/40 sm:block" />
								</div>

								<div className="flex min-w-0 items-start gap-3 sm:justify-end">
									<div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-500/10 text-red-500">
										<PiMapPin className="text-xl" />
									</div>
									<div className="min-w-0 sm:text-right">
										<p className="font-main text-sm text-(--secondary-text)">
											وجهة التسليم
										</p>
										<h3 className="truncate font-main text-lg font-bold text-(--primary-text)">
											{destination.city}
										</h3>
										<p className="truncate font-main text-base text-(--secondary-text)">
											{destination.region ||
												shipment.destination}
										</p>
										<p className="mt-2 inline-flex items-center gap-1.5 font-main text-sm text-(--secondary-text)">
											<PiCalendarBlank className="text-(--primary-color)" />
											{formatDate(shipment.deliveryAt)}
										</p>
									</div>
								</div>
							</div>
						</section>

						<section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
							<div className="rounded-2xl border border-(--tertiary-color)/20 bg-(--secondary-color) p-4 shadow-sm">
								<div className="flex items-center gap-2 text-(--secondary-text)">
									<PiShippingContainer className="text-lg text-(--primary-color)" />
									<span className="font-main text-sm">نوع البضاعة</span>
								</div>
								<p className="mt-2 truncate font-main text-base font-bold text-(--primary-text)">
									{shipment.goodsType || "غير محدد"}
								</p>
							</div>
							<div className="rounded-2xl border border-(--tertiary-color)/20 bg-(--secondary-color) p-4 shadow-sm">
								<div className="flex items-center gap-2 text-(--secondary-text)">
									<PiTag className="text-lg text-(--primary-color)" />
									<span className="font-main text-sm">التصنيف</span>
								</div>
								<p className="mt-2 truncate font-main text-base font-bold text-(--primary-text)">
									{shipment.shipmentType || "غير محدد"}
								</p>
							</div>
							<div className="rounded-2xl border border-(--tertiary-color)/20 bg-(--secondary-color) p-4 shadow-sm">
								<div className="flex items-center gap-2 text-(--secondary-text)">
									<PiFrameCorners className="text-lg text-(--primary-color)" />
									<span className="font-main text-sm">الوزن</span>
								</div>
								<p className="mt-2 truncate font-main text-base font-bold text-(--primary-text)">
									{shipment.weight ?? "—"} طن
								</p>
							</div>
							<div className="rounded-2xl border border-(--tertiary-color)/20 bg-(--secondary-color) p-4 shadow-sm">
								<div className="flex items-center gap-2 text-(--secondary-text)">
									<PiVectorThree className="text-lg text-(--primary-color)" />
									<span className="font-main text-sm">الأبعاد</span>
								</div>
								<p className="mt-2 truncate font-main text-base font-bold text-(--primary-text)">
									{shipment.length} × {shipment.width} ×{" "}
									{shipment.height} م
								</p>
							</div>
						</section>

						<section className="rounded-2xl border border-(--tertiary-color)/20 bg-(--secondary-color) p-5 shadow-sm">
							<div className="mb-3 flex items-center gap-2">
								<div className="flex h-9 w-9 items-center justify-center rounded-xl bg-(--primary-color)/10 text-(--primary-color)">
									<PiPackage className="text-lg" />
								</div>
								<div>
									<h2 className="font-main text-base font-bold text-(--primary-text)">
										تفاصيل الحمولة
									</h2>
									<p className="font-main text-sm text-(--secondary-text)">
										التغليف ومتطلبات النقل والوصف
									</p>
								</div>
							</div>
							<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
								<div className="rounded-xl bg-(--bg-color)/40 p-3">
									<p className="font-main text-sm text-(--secondary-text)">
										نوع التغليف
									</p>
									<p className="mt-1 font-main text-base font-semibold text-(--primary-text)">
										{shipment.packaging || "غير محدد"}
									</p>
								</div>
								<div className="rounded-xl bg-(--bg-color)/40 p-3">
									<p className="font-main text-sm text-(--secondary-text)">
										طريقة الدفع
									</p>
									<p className="mt-1 font-main text-base font-semibold text-(--primary-text)">
										{paymentMethodLabels[
											shipment.paymentType
										] ?? shipment.paymentType ?? "غير محددة"}
									</p>
								</div>
							</div>
							{shipment.description && (
								<p className="mt-3 whitespace-pre-line rounded-xl bg-(--bg-color)/40 p-3 font-main text-base leading-7 text-(--secondary-text)">
									{shipment.description}
								</p>
							)}
							{requirements.length > 0 && (
								<div className="mt-4">
									<h3 className="mb-2 font-main text-base font-semibold text-(--primary-text)">
										متطلبات خاصة
									</h3>
									<div className="flex flex-wrap gap-2">
										{requirements.map((requirement) => (
											<span
												key={requirement}
												className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/10 px-2.5 py-1.5 font-main text-sm font-medium text-emerald-700"
											>
												<PiCheckCircle />
												{requirement}
											</span>
										))}
									</div>
								</div>
							)}
						</section>

						<section className="rounded-2xl border border-(--tertiary-color)/20 bg-(--secondary-color) p-5 shadow-sm">
							<div className="mb-4 flex items-center justify-between gap-3">
								<div>
									<h2 className="font-main text-base font-bold text-(--primary-text)">
										صور الحمولة
									</h2>
									<p className="font-main text-sm text-(--secondary-text)">
										{shipmentImgs.length} صورة
									</p>
								</div>
								<PiPackage className="text-xl text-(--primary-color)" />
							</div>
							{shipmentImgs.length > 0 ? (
								<div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
									{shipmentImgs.map((image) => (
										<Dialog key={image.url}>
											<DialogTrigger asChild>
												<button
													type="button"
													className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-(--tertiary-color)/20"
													aria-label="عرض صورة الحمولة"
												>
													<img
														src={image.url}
														alt={`صورة ${shipment.shipmentId}`}
														loading="lazy"
														className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
													/>
												</button>
											</DialogTrigger>
											<DialogContent className="max-w-4xl border-0 bg-black/95 p-2">
												<img
													src={image.url}
													alt={`صورة الحمولة ${shipment.shipmentId}`}
													className="max-h-[80vh] w-full rounded-lg object-contain"
												/>
											</DialogContent>
										</Dialog>
									))}
								</div>
							) : (
								<p className="rounded-xl bg-(--bg-color)/40 p-5 text-center font-main text-base text-(--secondary-text)">
									لا توجد صور مرفقة بهذه الحمولة.
								</p>
							)}
						</section>

						<section className="rounded-2xl border border-(--tertiary-color)/20 bg-(--secondary-color) p-5 shadow-sm">
							<div className="mb-4 flex items-center justify-between gap-3">
								<div>
									<h2 className="font-main text-base font-bold text-(--primary-text)">
										المستندات المرفقة
									</h2>
									<p className="font-main text-sm text-(--secondary-text)">
										{shipmentFiles.length} مستند
									</p>
								</div>
								<PiFileText className="text-xl text-(--primary-color)" />
							</div>
							{shipmentFiles.length > 0 ? (
								<div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
									{shipmentFiles.map((file) => (
										<div
											key={file.url}
											className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-(--tertiary-color)/15 bg-(--bg-color)/30 p-3"
										>
											<div className="flex min-w-0 items-center gap-3">
												<div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-(--primary-color)/10 text-(--primary-color)">
													<PiFileText className="text-xl" />
												</div>
												<div className="min-w-0">
													<p className="truncate font-main text-base font-medium text-(--primary-text)">
														{file.name ||
															"مستند الحمولة"}
													</p>
													<p className="font-main text-sm text-(--secondary-text)">
														{[
															file.extension,
															file.size,
														]
															.filter(Boolean)
															.join(" • ") ||
															"ملف مرفق"}
													</p>
												</div>
											</div>
											<a
												href={file.url}
												target="_blank"
												rel="noopener noreferrer"
												className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-(--secondary-text) transition-colors hover:bg-(--primary-color)/10 hover:text-(--primary-color)"
												aria-label="فتح المستند"
											>
												<PiDownloadSimple className="text-xl" />
											</a>
										</div>
									))}
								</div>
							) : (
								<p className="rounded-xl bg-(--bg-color)/40 p-5 text-center font-main text-base text-(--secondary-text)">
									لا توجد مستندات مرفقة بهذه الحمولة.
								</p>
							)}
						</section>

						<section className="overflow-hidden rounded-2xl border border-(--tertiary-color)/20 bg-(--secondary-color) shadow-sm">
							<div className="border-b border-(--tertiary-color)/15 px-5 py-4">
								<h2 className="font-main text-base font-bold text-(--primary-text)">
									موقع المسار
								</h2>
								<p className="font-main text-sm text-(--secondary-text)">
									المسار التقريبي بين نقطتي الانطلاق والتسليم
								</p>
							</div>
							<div className="h-72 p-2 sm:h-96">
								<ShipmentMap
									originLat={shipment.origin_lat}
									originLng={shipment.origin_lng}
									destinationLat={shipment.destination_lat}
									destinationLng={shipment.destination_lng}
									originName={shipment.origin}
									destinationName={shipment.destination}
								/>
							</div>
						</section>
					</main>

					<aside className="col-span-12 flex flex-col gap-5 xl:col-span-4">
						<section className="rounded-2xl border border-(--tertiary-color)/20 bg-(--secondary-color) p-5 shadow-sm">
							<div className="flex items-center gap-3">
								{profile?.picture ? (
									<img
										src={profile.picture}
										alt={ownerName}
										className="h-12 w-12 rounded-full border border-(--tertiary-color)/20 object-cover"
									/>
								) : (
									<div className="flex h-12 w-12 items-center justify-center rounded-full bg-(--primary-color)/10 text-(--primary-color)">
										<PiUser className="text-xl" />
									</div>
								)}
								<div className="min-w-0">
									<p className="font-main text-sm text-(--secondary-text)">
										صاحب الحمولة
									</p>
									<h2 className="truncate font-main text-base font-bold text-(--primary-text)">
										{ownerName}
									</h2>
									{shipment.company?.companyName && (
										<p className="truncate font-main text-sm text-(--secondary-text)">
											{shipment.company.companyName}
										</p>
									)}
								</div>
							</div>
							{profile?.username && (
								<Link
									to={`/profile/${profile.username}`}
									className="mt-4 block"
								>
									<Button
										variant="outline"
										className="w-full font-main"
									>
										عرض الملف الشخصي
									</Button>
								</Link>
							)}
						</section>

						<Can permissions={["create:offers"]}>
							{shipment.status === "PENDING" && (
								<section className="rounded-2xl border border-(--primary-color)/20 bg-(--secondary-color) p-5 shadow-sm">
									<div className="mb-4">
										<p className="font-main text-sm font-medium text-(--primary-color)">
											قدّم عرضك
										</p>
										<h2 className="mt-1 font-main text-lg font-bold text-(--primary-text)">
											انقل هذه الحمولة
										</h2>
										{suggestedBudget && (
											<div className="mt-3 rounded-xl bg-(--primary-color)/5 p-3">
												<p className="font-main text-sm text-(--secondary-text)">
													الميزانية المقترحة
												</p>
												<p className="mt-1 font-main text-xl font-bold text-(--primary-color)">
													{suggestedBudget}
												</p>
											</div>
										)}
									</div>

									<label
										htmlFor="price"
										className="mb-4 flex flex-col gap-1.5"
									>
										<span className="font-main text-base font-medium text-(--primary-text)">
											سعرك
										</span>
										<input
											type="number"
											min="0"
											step="0.01"
											onChange={updateOfferField}
											name="price"
											id="price"
											value={offer.price}
											placeholder="أدخل قيمة العرض"
											className="h-11 rounded-xl border border-(--tertiary-color)/25 bg-(--bg-color)/30 px-3 font-main text-base text-(--primary-text) outline-none transition focus:border-(--primary-color) focus:ring-2 focus:ring-(--primary-color)/15"
										/>
									</label>

									<label
										htmlFor="proposal"
										className="mb-4 flex flex-col gap-1.5"
									>
										<span className="font-main text-base font-medium text-(--primary-text)">
											ملاحظات
											<span className="font-normal text-(--secondary-text)">
												{" "}
												(اختياري)
											</span>
										</span>
										<textarea
											onChange={updateOfferField}
											name="proposal"
											id="proposal"
											value={offer.proposal}
											rows={4}
											placeholder="أضف تفاصيل تساعد صاحب الحمولة على تقييم عرضك"
											className="resize-y rounded-xl border border-(--tertiary-color)/25 bg-(--bg-color)/30 p-3 font-main text-base text-(--primary-text) outline-none transition focus:border-(--primary-color) focus:ring-2 focus:ring-(--primary-color)/15"
										/>
									</label>

									<Button
										onClick={handleOfferSubmit}
										disabled={isOfferPending}
										size="lg"
										className="w-full gap-2 rounded-xl font-main"
									>
										{isOfferPending ? (
											<Spinner />
										) : (
											<>
												<PiCheckCircle className="text-lg" />
												{t("إرسال العرض")}
											</>
										)}
									</Button>
									<p className="mt-3 text-center font-main text-sm text-(--secondary-text)">
										بإرسال عرضك، فإنك توافق على شروط الخدمة.
									</p>
								</section>
							)}
						</Can>
					</aside>
				</div>
			</section>
		</Main>
	);
}

export default Shipment;
