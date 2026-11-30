import { Button } from "@/components/ui/button";
import {
	PiArrowLeft,
	PiCheckCircle,
	PiChatDots,
	PiMapPin,
	PiPackage,
	PiXCircle,
} from "react-icons/pi";
import { useRecentOffer } from "@/api/hooks/offers/useRecentOffer";
import { Link } from "react-router-dom";
import { useAcceptOffer } from "@/api/hooks/offers/useAcceptOffer";
import { useRejectOffer } from "@/api/hooks/offers/useRejectOffer";
import { Spinner } from "@/components/ui/spinner";
import { useProps } from "@/components/PropsProvider";

function RecentOffers() {
	const { user } = useProps();
	const { data } = useRecentOffer();
	const recentOffers = data?.data;

	const isTransportation = user?.companyType === "TRANSPORTATION";
	const isManufacturer = user?.companyType === "MANUFACTURER";

	const { mutate: acceptOffer, isPending: isAcceptPending } = useAcceptOffer();
	const { mutate: rejectOffer, isPending: isRejectPending } = useRejectOffer();

	const handleOfferAction = (action: string, offerId: string) => {
		if (action === "reject") {
			if (!offerId) return;
			rejectOffer(offerId);
		}

		if (action === "accept") {
			if (!offerId) return;
			acceptOffer(offerId);
		}
	};

	const getStatusBadgeColor = (
		status: "PENDING" | "ACCEPTED" | "REJECTED" | undefined,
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
			case "REJECTED":
				return {
					bg: "bg-red-500/10",
					text: "text-red-700",
					label: "مرفوض",
				};
			case "ACCEPTED":
				return {
					bg: "bg-green-500/10",
					text: "text-green-700",
					label: "مقبول",
				};
			default:
				return { bg: "", text: "", label: "" };
		}
	};

	return (
		<div className="w-full h-full bg-(--secondary-color) rounded-20 p-6 border border-(--tertiary-color)/20">
			<div className="flex items-center justify-between mb-3">
				<h2 className="text-xl font-bold text-(--primary-text)">
					{isManufacturer && "آخر العروض المستلمة"}
					{isTransportation && "آخر عروضك"}
				</h2>
				<span className="text-sm text-(--tertiary-color)">
					{recentOffers?.length} عرض
				</span>
			</div>

			{recentOffers?.length === 0 ? (
				<div className="py-12 flex flex-col items-center justify-center">
					<div className="w-16 h-16 rounded-full bg-(--primary-color)/10 flex items-center justify-center mb-4">
						<PiChatDots className="text-3xl text-(--primary-color)" />
					</div>
					<p className="text-(--tertiary-color) text-center">
						{isManufacturer
							? "لم تتلقى أي عروض حتى الآن"
							: "أخر عروضك حتى الآن"}
					</p>
				</div>
			) : (
				<div className="space-y-3 max-h-96 overflow-y-auto scrollbar-hidden">
					{recentOffers?.map((offer) => {
						const statusColor = getStatusBadgeColor(offer.status);
						return (
							<div
								key={offer.id}
								className="rounded-xl border border-(--tertiary-color)/20 bg-(--secondary-color) p-3 transition-colors hover:border-(--primary-color)/40"
							>
								<div className="flex items-center justify-between gap-3">
									<div className="flex min-w-0 items-center gap-2.5">
										<div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-(--primary-color)/10 text-(--primary-color)">
											<PiPackage className="text-lg" />
										</div>
										<div className="min-w-0">
											<p className="font-main text-[11px] leading-4 text-(--secondary-text)">
												رقم الشحنة
											</p>
											<Link
												to={`/dashboard/shipments/${offer.shipment?.id}`}
												className="block truncate font-main text-sm font-semibold text-(--primary-text) hover:text-(--primary-color)"
											>
												{offer.shipment?.shipmentId}
											</Link>
										</div>
									</div>
									<span
										className={`shrink-0 rounded-full px-2.5 py-1 font-main text-[11px] font-medium ${statusColor.text} ${statusColor.bg}`}
									>
										{statusColor.label}
									</span>
								</div>

								<div className="mt-3 grid grid-cols-2 gap-2">
									<div className="rounded-lg bg-(--primary-color)/5 px-3 py-2">
										<p className="font-main text-[11px] text-(--secondary-text)">
											السعر
										</p>
										<p className="mt-0.5 truncate font-main text-base font-bold leading-tight text-(--primary-color)">
											{offer.price}
										</p>
									</div>
									<div className="rounded-lg bg-(--tertiary-color)/5 px-3 py-2">
										<p className="font-main text-[11px] text-(--secondary-text)">
											الوقت المتوقع
										</p>
										<p className="mt-0.5 truncate font-main text-sm font-semibold leading-tight text-(--primary-text)">
											{offer.shipment?.ETA}
										</p>
									</div>
								</div>

								<div className="mt-2 flex min-w-0 items-center gap-2 rounded-lg px-1 py-1 text-(--secondary-text)">
									<PiMapPin className="shrink-0 text-base text-(--primary-color)" />
									<p className="min-w-0 truncate font-main text-xs">
										{offer.shipment?.origin}
									</p>
									<PiArrowLeft className="shrink-0 text-xs text-(--tertiary-color)" />
									<p className="min-w-0 truncate font-main text-xs">
										{offer.shipment?.destination}
									</p>
								</div>

								{isManufacturer && (
									<div className="mt-2 flex items-center gap-2 border-t border-(--tertiary-color)/15 pt-2">
										<Button
											size="sm"
											className="h-8 flex-1 gap-1.5 rounded-lg bg-(--primary-color) px-3 text-xs hover:bg-(--primary-color)/80"
											onClick={() =>
												handleOfferAction(
													"accept",
													offer.id,
												)
											}
											disabled={isAcceptPending}
										>
											{isAcceptPending ? (
												<Spinner />
											) : (
												<>
													<PiCheckCircle className="text-base" />
													قبول
												</>
											)}
										</Button>
										<Button
											size="sm"
											variant="outline"
											className="h-8 flex-1 gap-1.5 rounded-lg px-3 text-xs"
											onClick={() =>
												handleOfferAction(
													"reject",
													offer.id,
												)
											}
											disabled={isRejectPending}
										>
											{isRejectPending ? (
												<Spinner />
											) : (
												<>
													<PiXCircle className="text-base" />
													رفض
												</>
											)}
										</Button>
									</div>
								)}
							</div>
						);
					})}
				</div>
			)}
		</div>
	);
}

export default RecentOffers;
