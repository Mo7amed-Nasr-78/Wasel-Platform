import { AlertCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { PiArrowLeft, PiTruck } from "react-icons/pi";
import { useTrucks } from "@/api/hooks/trucks/useTrucks";
import type { Truck } from "@/shared/interfaces/Interfaces";

function TrucksInWorkCard() {
	const { data, isLoading, isError } = useTrucks();
	const trucks: Truck[] = Array.isArray(data?.data)
		? data.data.filter((truck: Truck) => truck.status === "IN_WORK")
		: [];

	return (
		<section className="flex w-full flex-col overflow-hidden rounded-20 border border-(--tertiary-color)/20 bg-(--secondary-color) p-6 lg:h-full lg:min-h-0">
			<header className="mb-4 flex shrink-0 items-center justify-between gap-3 sm:mb-6">
				<h2 className="font-main text-xl font-bold text-(--primary-text)">
					الشاحنات في العمل
				</h2>
				{!isLoading && !isError && (
					<span className="shrink-0 text-sm font-main text-(--tertiary-color)">
						{trucks.length} شاحنة
					</span>
				)}
			</header>

			{isLoading ? (
				<div
					aria-label="جارٍ تحميل الشاحنات"
					className="min-h-0 flex-1 space-y-2 overflow-y-auto scrollbar-hidden"
				>
					{[1, 2].map((item) => (
						<div
							key={item}
							className="flex animate-pulse items-center gap-3 rounded-xl bg-(--bg-color)/60 p-3"
						>
							<div className="h-10 w-10 rounded-xl bg-(--tertiary-color)/25" />
							<div className="space-y-2">
								<div className="h-3.5 w-32 rounded bg-(--tertiary-color)/25" />
								<div className="h-3 w-24 rounded bg-(--tertiary-color)/20" />
							</div>
						</div>
					))}
				</div>
			) : isError ? (
				<div
					role="alert"
					className="flex min-h-0 flex-1 items-center gap-2 rounded-xl bg-red-500/10 p-4 text-sm text-red-700"
				>
					<AlertCircle className="h-4 w-4 shrink-0" />
					تعذّر تحميل بيانات الشاحنات.
				</div>
			) : trucks.length > 0 ? (
				<div className="min-h-0 flex-1 space-y-3 overflow-y-auto scrollbar-hidden">
					{trucks.slice(0, 3).map((truck) => (
						<div
							key={truck.id}
							className="group flex items-center justify-between gap-3 rounded-xl border border-(--tertiary-color)/15 bg-(--bg-color)/35 p-3.5 transition duration-200 hover:-translate-y-0.5 hover:border-sky-500/30 hover:bg-sky-500/5 hover:shadow-sm"
						>
							<div className="flex min-w-0 items-center gap-3">
								<span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-500/10 text-sky-700 ring-1 ring-sky-500/10">
									<PiTruck className="h-5 w-5" />
								</span>
								<div className="min-w-0">
									<p className="truncate font-main text-sm font-semibold text-(--primary-text)">
										{truck.truck_num}
									</p>
									<p className="mt-1 truncate font-main text-xs text-(--secondary-text)">
										{truck.truck_type} · {truck.truck_model}
									</p>
								</div>
							</div>
							<span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-sky-500/10 px-2.5 py-1.5 font-main text-[11px] font-semibold text-sky-700">
								<span className="h-1.5 w-1.5 rounded-full bg-sky-500 shadow-[0_0_0_3px_rgba(14,165,233,0.12)]" />
								في العمل
							</span>
						</div>
					))}
				</div>
			) : (
				<div className="flex min-h-0 flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-(--tertiary-color)/35 bg-(--bg-color)/35 px-4 py-6 text-center">
					<PiTruck className="h-7 w-7 text-(--secondary-text)/50" />
					<p className="mt-2 text-sm font-medium text-(--primary-text)">
						لا توجد شاحنات في العمل حالياً
					</p>
				</div>
			)}

			<Link
				to="/dashboard/trucks"
				className="mt-4 inline-flex shrink-0 items-center gap-1.5 border-t border-(--tertiary-color)/15 pt-4 font-main text-sm font-semibold text-(--primary-color) transition-all hover:gap-2.5 focus-visible:outline-none focus-visible:underline sm:mt-5"
			>
				إدارة الشاحنات
				<PiArrowLeft className="h-4 w-4" />
			</Link>
		</section>
	);
}

export default TrucksInWorkCard;
