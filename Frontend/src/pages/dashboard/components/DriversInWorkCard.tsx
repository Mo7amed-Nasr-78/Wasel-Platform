import { AlertCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { PiArrowLeft, PiSteeringWheel } from "react-icons/pi";
import { useDrivers } from "@/api/hooks/drivers/useDrivers";
import type { Driver } from "@/shared/interfaces/Interfaces";

function DriversInWorkCard() {
	const { data, isLoading, isError } = useDrivers(true, {
		status: "IN_WORK",
	});
	const drivers: Driver[] = Array.isArray(data?.data?.drivers)
		? data.data.drivers
		: [];
	const inWorkCount = data?.data?.meta?.inWork ?? drivers.length;

	return (
		<section className="flex w-full flex-col overflow-hidden rounded-20 border border-(--tertiary-color)/20 bg-(--secondary-color) p-6 lg:h-full lg:min-h-0">
			<header className="mb-4 flex shrink-0 items-center justify-between gap-3 sm:mb-6">
				<h2 className="font-main text-xl font-bold text-(--primary-text)">
					السائقون في العمل
				</h2>
				{!isLoading && !isError && (
					<span className="shrink-0 text-sm font-main text-(--tertiary-color)">
						{inWorkCount} سائق
					</span>
				)}
			</header>

			{isLoading ? (
				<div
					aria-label="جارٍ تحميل السائقين"
					className="min-h-0 flex-1 space-y-2 overflow-y-auto scrollbar-hidden"
				>
					{[1, 2].map((item) => (
						<div
							key={item}
							className="flex animate-pulse items-center gap-3 rounded-xl bg-(--bg-color)/60 p-3"
						>
							<div className="h-10 w-10 rounded-full bg-(--tertiary-color)/25" />
							<div className="space-y-2">
								<div className="h-3.5 w-32 rounded bg-(--tertiary-color)/25" />
								<div className="h-3 w-20 rounded bg-(--tertiary-color)/20" />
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
					تعذّر تحميل بيانات السائقين.
				</div>
			) : drivers.length > 0 ? (
				<div className="min-h-0 flex-1 space-y-3 overflow-y-auto scrollbar-hidden">
					{drivers.slice(0, 3).map((driver) => (
						<div
							key={driver.id}
							className="group flex items-center justify-between gap-3 rounded-xl border border-(--tertiary-color)/15 bg-(--bg-color)/35 p-3.5 transition duration-200 hover:-translate-y-0.5 hover:border-(--primary-color)/30 hover:bg-(--primary-color)/5 hover:shadow-sm"
						>
							<div className="flex min-w-0 items-center gap-3">
								<div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-(--primary-color)/10 text-sm font-bold text-(--primary-color) ring-1 ring-(--primary-color)/10">
									{driver.first_name.charAt(0)}
									{driver.last_name.charAt(0)}
								</div>
								<div className="min-w-0">
									<p className="truncate font-main text-sm font-semibold text-(--primary-text)">
										{driver.first_name} {driver.last_name}
									</p>
									<p className="mt-1 truncate font-main text-xs text-(--secondary-text)">
										{driver.driverId}
									</p>
								</div>
							</div>
							<span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1.5 font-main text-[11px] font-semibold text-emerald-700">
								<span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shadow-[0_0_0_3px_rgba(16,185,129,0.12)]" />
								في العمل
							</span>
						</div>
					))}
				</div>
			) : (
				<div className="flex min-h-0 flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-(--tertiary-color)/35 bg-(--bg-color)/35 px-4 py-6 text-center">
					<PiSteeringWheel className="h-7 w-7 text-(--secondary-text)/50" />
					<p className="mt-2 text-sm font-medium text-(--primary-text)">
						لا يوجد سائقون في العمل حالياً
					</p>
				</div>
			)}

			<Link
				to="/dashboard/drivers"
				className="mt-4 inline-flex shrink-0 items-center gap-1.5 border-t border-(--tertiary-color)/15 pt-4 font-main text-sm font-semibold text-(--primary-color) transition-all hover:gap-2.5 focus-visible:outline-none focus-visible:underline sm:mt-5"
			>
				إدارة السائقين
				<PiArrowLeft className="h-4 w-4" />
			</Link>
		</section>
	);
}

export default DriversInWorkCard;
