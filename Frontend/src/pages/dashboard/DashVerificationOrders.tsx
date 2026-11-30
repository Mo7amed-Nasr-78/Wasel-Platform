import { useState } from "react";
import { useVerificationOrders } from "@/api/hooks/companies/useVerificationOrders";
import type { VerificationOrderStatus } from "@/api/services/companies.service";
import Loader from "@/components/Loader";
import type { FilterConfig } from "@/pages/dashboard/config/filters";
import { ReusableFilters } from "./components/filters/ReusableFilters";
import { PiShieldCheck, PiWarningCircle } from "react-icons/pi";
import DashHeader from "./components/DashHeader";
import {
	VerificationOrdersDataTable,
	type VerificationOrder,
} from "./components/VerificationOrdersDataTable";

const verificationOrderFilters: FilterConfig[] = [
	{
		name: "الحالة",
		key: "status",
		type: "select",
		options: [
			{ label: "قيد المراجعة", value: "PENDING" },
			{ label: "مقبول", value: "APPROVED" },
			{ label: "مرفوض", value: "REJECTED" },
		],
	},
	{
		name: "تاريخ الإنشاء",
		key: "createdAt",
		type: "date",
		placeholder: "اختر تاريخ",
	},
];

interface VerificationOrderFilters {
	status: VerificationOrderStatus | "";
	createdAt: string | undefined;
}

const verificationOrderStatuses: VerificationOrderStatus[] = [
	"PENDING",
	"APPROVED",
	"REJECTED",
];

const initialFilters: VerificationOrderFilters = {
	status: "",
	createdAt: undefined,
};

function isVerificationOrderStatus(
	value: string,
): value is VerificationOrderStatus {
	return verificationOrderStatuses.some((status) => status === value);
}

function DashVerificationOrders() {
	const [filters, setFilters] =
		useState<VerificationOrderFilters>(initialFilters);
	const { data, isLoading, error } = useVerificationOrders({
		status: filters.status || undefined,
		createdAt: filters.createdAt,
	});
	const orders: VerificationOrder[] = data?.data ?? [];

	const handleFilterChange = (key: string, value: unknown) => {
		if (
			key === "status" &&
			typeof value === "string" &&
			(value === "" || isVerificationOrderStatus(value))
		) {
			setFilters((current) => ({ ...current, status: value }));
		}
		if (
			key === "createdAt" &&
			(typeof value === "string" || value === undefined)
		) {
			setFilters((current) => ({
				...current,
				createdAt: value,
			}));
		}
	};

	if (isLoading) {
		return (
			<div className="flex h-full items-center justify-center">
				<Loader />
			</div>
		);
	}

	if (error) {
		return (
			<div className="flex h-full flex-col items-center justify-center gap-3">
				<PiWarningCircle className="text-4xl text-red-500" />
				<p className="font-main text-lg text-red-500">
					حدث خطأ أثناء تحميل طلبات التوثيق
				</p>
			</div>
		);
	}

	return (
		<div className="flex h-full w-full flex-col overflow-hidden">
			<DashHeader title="طلبات التوثيق" />

			<div className="mb-4 rounded-xl border border-(--tertiary-color)/20 bg-(--secondary-color) p-4 shadow-sm">
				<ReusableFilters
					configs={verificationOrderFilters}
					values={filters}
					onChange={handleFilterChange}
					onClear={() => setFilters(initialFilters)}
				/>
			</div>

			<div className="flex min-h-0 flex-1 flex-col">
				{orders.length === 0 ? (
					<div className="flex h-full flex-col items-center justify-center gap-3 rounded-2xl border border-(--tertiary-color)/20 bg-(--secondary-color) p-8">
						<PiShieldCheck className="text-5xl text-(--tertiary-color)" />
						<p className="font-main text-lg text-(--secondary-text)">
							{filters.status || filters.createdAt
								? "لا توجد طلبات مطابقة للفلاتر"
								: "لا توجد طلبات توثيق حتى الآن"}
						</p>
					</div>
				) : (
					<VerificationOrdersDataTable orders={orders} />
				)}
			</div>
		</div>
	);
}

export default DashVerificationOrders;
