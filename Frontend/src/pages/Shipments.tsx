import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import axios from "axios";
import toast from "react-hot-toast";
import {
	PiArrowLeft,
	PiCalendarBlank,
	PiChatDots,
	PiFaders,
	PiMapPin,
	PiPlus,
	PiRowsFill,
	PiSquaresFourFill,
} from "react-icons/pi";
import { Button } from "@/components/ui/button";
import Can from "@/components/Can";
import Loader from "@/components/Loader";
import Main from "@/components/Main";
import PageTitle from "@/components/PageTitle";
import { useShipments } from "@/api/hooks/shipments/useShipments";
import ShipmentCard from "@/components/ShipmentCard";
import { ReusableFilters } from "@/pages/dashboard/components/filters/ReusableFilters";
import { shipmentFilters } from "@/pages/dashboard/config/filters";
import type { Shipment, ShipmentFilter } from "@/shared/interfaces/Interfaces";

const initialFilters: ShipmentFilter = {
	search: "",
	type: "",
	urgent: false,
	status: ["PENDING"],
	minWeight: undefined,
	maxWeight: undefined,
	pickupAt: undefined,
	deliveryAt: undefined,
	noFriday: false,
	additionalInsurance: false,
	twoDrivers: false,
};

const availableShipmentFilters = shipmentFilters.map((filter) =>
	filter.key === "search"
		? {
				...filter,
				placeholder: "رقم الحمولة أو مدينة الانطلاق والوصول",
			}
		: filter,
);

function formatDate(value: Date | undefined) {
	if (!value || Number.isNaN(new Date(value).getTime())) {
		return "غير محدد";
	}

	return new Date(value).toLocaleDateString("ar-SA", {
		day: "numeric",
		month: "short",
		year: "numeric",
	});
}

function ShipmentListRow({ shipment }: { shipment: Shipment }) {
	return (
		<article className="flex flex-col gap-4 p-4 transition-colors hover:bg-(--primary-color)/[0.03] sm:flex-row sm:items-center sm:justify-between">
			<div className="min-w-0 flex-1">
				<Link
					to={`/shipments/${shipment.id}`}
					className="font-main text-sm font-bold text-(--primary-color) hover:underline"
				>
					{shipment.shipmentId || shipment.id}
				</Link>
				<div className="mt-2 flex min-w-0 items-center gap-2 font-main text-sm text-(--primary-text)">
					<PiMapPin className="shrink-0 text-(--primary-color)" />
					<span className="truncate">
						{shipment.origin.split("-")[0]}
					</span>
					<PiArrowLeft className="shrink-0 text-(--tertiary-color)" />
					<span className="truncate">
						{shipment.destination.split("-")[0]}
					</span>
				</div>
			</div>

			<div className="grid grid-cols-3 gap-3 sm:w-[min(100%,26rem)]">
				<div>
					<p className="font-main text-xs text-(--secondary-text)">
						موعد التحميل
					</p>
					<p className="mt-1 flex items-center gap-1 font-main text-xs font-medium text-(--primary-text)">
						<PiCalendarBlank className="shrink-0 text-(--primary-color)" />
						{formatDate(shipment.pickupAt)}
					</p>
				</div>
				<div>
					<p className="font-main text-xs text-(--secondary-text)">
						موعد التسليم
					</p>
					<p className="mt-1 flex items-center gap-1 font-main text-xs font-medium text-(--primary-text)">
						<PiCalendarBlank className="shrink-0 text-(--primary-color)" />
						{formatDate(shipment.deliveryAt)}
					</p>
				</div>
				<div>
					<p className="font-main text-xs text-(--secondary-text)">
						العروض
					</p>
					<p className="mt-1 flex items-center gap-1 font-main text-xs font-medium text-(--primary-text)">
						<PiChatDots className="shrink-0 text-(--primary-color)" />
						{shipment.offerCount || 0}
					</p>
				</div>
			</div>

			<Link to={`/shipments/${shipment.id}`} className="shrink-0">
				<Button size="sm" variant="outline" className="w-full font-main sm:w-auto">
					عرض التفاصيل
				</Button>
			</Link>
		</article>
	);
}

function Shipments() {
	const { t } = useTranslation();
	const [filters, setFilters] = useState<ShipmentFilter>(initialFilters);
	const [searchInput, setSearchInput] = useState(initialFilters.search);
	const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
	const { data, isLoading, isError, error, refetch } = useShipments(filters);
	const shipments: Shipment[] = data?.data?.shipments || [];
	const total = data?.data?.total ?? shipments.length;

	useEffect(() => {
		const timeout = window.setTimeout(() => {
			setFilters((current) =>
				current.search === searchInput
					? current
					: { ...current, search: searchInput },
			);
		}, 300);

		return () => window.clearTimeout(timeout);
	}, [searchInput]);

	useEffect(() => {
		if (!isError) return;

		const axiosMessage = axios.isAxiosError(error)
			? error.response?.data?.message
			: undefined;
		toast.error(axiosMessage || "حدث خطأ ما");
	}, [isError, error]);

	const clearFilters = () => {
		setFilters({ ...initialFilters, search: "", status: [] });
		setSearchInput("");
	};

	const handleFilterChange = (key: string, value: unknown) => {
		if (key === "search") {
			setSearchInput(String(value ?? ""));
			return;
		}

		setFilters(
			(current) =>
				({ ...current, [key]: value }) as ShipmentFilter,
		);
	};

	const filterValues = {
		...filters,
		search: searchInput,
	};

	return (
		<Main>
			<section className="container mx-auto mb-24 min-h-screen px-4 pt-28 sm:px-0">
				<div className="flex flex-wrap items-center justify-between gap-4">
					<PageTitle title="الحمولات المتاحة" />
					<Can permissions={["create:shipments"]}>
						<Link to="/newShipment">
							<Button size="lg" className="gap-2 px-6 font-main">
								<PiPlus className="text-lg" />
								إضافة حمولة
							</Button>
						</Link>
					</Can>
				</div>

				<div className="space-y-5">
					<section className="rounded-2xl border border-(--tertiary-color)/20 bg-(--secondary-color) p-4 shadow-sm sm:p-5">
						<ReusableFilters
							configs={availableShipmentFilters}
							values={
								filterValues as unknown as Record<
									string,
									unknown
								>
							}
							onChange={handleFilterChange}
							onClear={clearFilters}
						/>
					</section>

					<section className="overflow-hidden rounded-2xl border border-(--tertiary-color)/20 bg-(--secondary-color) shadow-sm">
						<div className="flex flex-wrap items-center justify-between gap-3 border-b border-(--tertiary-color)/15 px-4 py-4 sm:px-5">
							<div>
								<p className="font-main text-sm text-(--secondary-text)">
									الحمولات المطابقة
								</p>
								<p className="mt-0.5 font-main text-xl font-bold text-(--primary-text)">
									<span className="text-(--primary-color)">
										{total.toLocaleString("ar-SA")}
									</span>{" "}
									حمولة
								</p>
							</div>

							<div
								className="flex items-center gap-1 rounded-xl border border-(--tertiary-color)/20 bg-(--bg-color)/30 p-1"
								role="group"
								aria-label="طريقة عرض الحمولات"
							>
								<button
									type="button"
									onClick={() => setViewMode("grid")}
									aria-label="عرض كبطاقات"
									aria-pressed={viewMode === "grid"}
									className={`flex h-9 w-10 items-center justify-center rounded-lg transition-colors ${
										viewMode === "grid"
											? "bg-(--primary-color) text-white shadow-sm"
											: "text-(--secondary-text) hover:bg-(--tertiary-color)/10"
									}`}
								>
									<PiSquaresFourFill className="text-xl" />
								</button>
								<button
									type="button"
									onClick={() => setViewMode("list")}
									aria-label="عرض كقائمة"
									aria-pressed={viewMode === "list"}
									className={`flex h-9 w-10 items-center justify-center rounded-lg transition-colors ${
										viewMode === "list"
											? "bg-(--primary-color) text-white shadow-sm"
											: "text-(--secondary-text) hover:bg-(--tertiary-color)/10"
									}`}
								>
									<PiRowsFill className="text-xl" />
								</button>
							</div>
						</div>

						<div
							className="min-h-72"
							aria-busy={isLoading}
						>
							{isLoading ? (
								<div className="flex min-h-72 items-center justify-center">
									<Loader />
								</div>
							) : isError ? (
								<div className="flex min-h-72 flex-col items-center justify-center gap-3 p-6 text-center">
									<p className="font-main text-sm text-red-500">
										تعذر تحميل الحمولات. حاول مرة أخرى.
									</p>
									<Button
										variant="outline"
										onClick={() => refetch()}
										className="font-main"
									>
										إعادة المحاولة
									</Button>
								</div>
							) : shipments.length > 0 ? (
								viewMode === "grid" ? (
									<div className="grid grid-cols-12 gap-4 p-4 sm:p-5">
										{shipments.map((shipment) => (
											<ShipmentCard
												key={
													shipment.id ||
													shipment.shipmentId
												}
												shipment={shipment}
											/>
										))}
									</div>
								) : (
									<div className="divide-y divide-(--tertiary-color)/15">
										{shipments.map((shipment) => (
											<ShipmentListRow
												key={
													shipment.id ||
													shipment.shipmentId
												}
												shipment={shipment}
											/>
										))}
									</div>
								)
							) : (
								<div className="flex min-h-72 flex-col items-center justify-center gap-3 p-6 text-center">
									<div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-(--primary-color)/10 text-(--primary-color)">
										<PiFaders className="text-2xl" />
									</div>
									<div>
										<h3 className="font-main font-semibold text-(--primary-text)">
											{t("No shipments found")}
										</h3>
										<p className="mt-1 font-main text-sm text-(--secondary-text)">
											جرّب تغيير الفلاتر أو مسحها لعرض
											المزيد من الحمولات.
										</p>
									</div>
									<Button
										variant="outline"
										onClick={clearFilters}
										className="font-main"
									>
										مسح الفلاتر
									</Button>
								</div>
							)}
						</div>
					</section>
				</div>
			</section>
		</Main>
	);
}

export default Shipments;
