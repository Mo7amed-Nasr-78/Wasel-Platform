import { useBalance } from "@/api/hooks/balance/useBalance";
import { useTransactions } from "@/api/hooks/balance/useTransactions";
import { useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { Button } from "@/components/ui/button";
import Loader from "@/components/Loader";
import DashHeader from "./components/DashHeader";
import PaymentDialog from "@/components/PaymentDialog";
import { ReusableDataTable } from "./components/ReusableDataTable";
import {
	PiPlus,
	PiArrowDown,
	PiArrowUp,
	PiWallet,
	PiCheckCircle,
	PiClock,
} from "react-icons/pi";

interface Transaction {
	id: string;
	type: string;
	amount: string | number;
	status: string;
	createdAt: string;
	description: string;
	paymentMethod?: string;
}

const CREDIT_TYPES = new Set(["RECHARGE", "TOP_UP", "REFUND", "PAYMENT_IN"]);

const statusConfig: Record<string, { label: string; color: string }> = {
	COMPLETED: { label: "مكتمل", color: "bg-green-100 text-green-700" },
	PENDING: { label: "معلق", color: "bg-yellow-100 text-yellow-700" },
	SUCCESS: { label: "مكتمل", color: "bg-green-100 text-green-700" },
	FAILED: { label: "فشل", color: "bg-red-100 text-red-700" },
	CANCELLED: { label: "ملغى", color: "bg-red-100 text-red-700" },
};

const formatDate = (iso: string) => {
	if (!iso) return "-";
	return new Date(iso).toLocaleDateString("ar-EG", {
		year: "numeric",
		month: "long",
		day: "numeric",
	});
};

const transactionColumns: ColumnDef<Transaction>[] = [
	{
		accessorFn: (transaction) =>
			transaction.description || transaction.type,
		id: "description",
		header: "الوصف",
		cell: ({ row }) => {
			const transaction = row.original;
			const isCredit = CREDIT_TYPES.has(transaction.type);

			return (
				<div className="flex items-center gap-3">
					<div
						className={`flex h-8 w-8 items-center justify-center rounded-full ${
							isCredit
								? "bg-green-100 text-green-600"
								: "bg-red-100 text-red-600"
						}`}
					>
						{isCredit ? (
							<PiArrowDown className="text-sm" />
						) : (
							<PiArrowUp className="text-sm" />
						)}
					</div>
					<div>
						<p className="font-main text-sm text-(--primary-text)">
							{transaction.description || transaction.type}
						</p>
						{transaction.paymentMethod && (
							<p className="font-main text-xs text-(--secondary-text)">
								{transaction.paymentMethod}
							</p>
						)}
					</div>
				</div>
			);
		},
	},
	{
		accessorKey: "createdAt",
		header: "التاريخ",
		cell: ({ row }) => (
			<span className="font-main text-sm text-(--secondary-text)">
				{formatDate(row.original.createdAt)}
			</span>
		),
	},
	{
		accessorFn: (transaction) => Number(transaction.amount),
		id: "amount",
		header: "المبلغ",
		cell: ({ row }) => {
			const isCredit = CREDIT_TYPES.has(row.original.type);
			const amount = Math.abs(Number(row.original.amount));

			return (
				<span
					className={`font-main text-sm font-medium ${
						isCredit ? "text-green-600" : "text-red-600"
					}`}
				>
					{isCredit ? "+" : "-"}
					{amount.toLocaleString()} ر.س
				</span>
			);
		},
	},
	{
		accessorKey: "status",
		header: "الحالة",
		cell: ({ row }) => {
			const status = statusConfig[row.original.status] || {
				label: row.original.status,
				color: "bg-gray-100 text-gray-700",
			};

			return (
				<span
					className={`rounded-full px-2 py-1 text-xs font-medium ${status.color}`}
				>
					{status.label}
				</span>
			);
		},
	},
];

function DashBalance() {
	const [isPaymentOpen, setIsPaymentOpen] = useState(false);
	const { data: balanceData, isLoading, error } = useBalance();
	const { data: transactionsData } = useTransactions();

	const balance = balanceData?.data?.balance || {
		total: 0,
		pending: 0,
		available: 0,
	};
	const transactions: Transaction[] =
		transactionsData?.data?.data?.transactions || [];
	const stats = [
		{
			label: "الرصيد الكلي",
			value: balance.total?.toLocaleString() || 0,
			icon: PiWallet,
			iconClass: "bg-(--primary-color)/10 text-(--primary-color)",
			valueClass: "text-(--primary-text)",
		},
		{
			label: "متاح",
			value: balance.available?.toLocaleString() || 0,
			icon: PiCheckCircle,
			iconClass: "bg-green-100 text-green-600",
			valueClass: "text-green-600",
		},
		{
			label: "معلق",
			value: balance.pending?.toLocaleString() || 0,
			icon: PiClock,
			iconClass: "bg-yellow-100 text-yellow-600",
			valueClass: "text-yellow-600",
		},
	];

	if (isLoading) {
		return (
			<div className="flex items-center justify-center h-screen">
				<Loader />
			</div>
		);
	}

	if (error) {
		return (
			<div className="flex flex-col items-center justify-center h-screen gap-4">
				<p className="text-red-500 text-lg">
					حدث خطأ أثناء تحميل الرصيد
				</p>
				<p className="text-gray-600">
					{(error as Error).message}
				</p>
			</div>
		);
	}

	return (
		<div className="w-full h-full overflow-hidden flex flex-col">
			<DashHeader title="الرصيد" />

			<div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
				{stats.map(({ label, value, icon: Icon, iconClass, valueClass }) => (
					<div
						key={label}
						className="flex min-w-0 items-center gap-3 rounded-xl border border-(--tertiary-color)/20 bg-(--secondary-color) px-3 py-2.5"
					>
						<div
							className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${iconClass}`}
						>
							<Icon aria-hidden="true" className="h-5 w-5" />
						</div>
						<div className="min-w-0">
							<p className="truncate font-main text-xs text-(--secondary-text)">
								{label}
							</p>
							<p
								className={`font-main text-lg font-bold leading-tight ${valueClass}`}
							>
								{value}{" "}
								<span className="text-xs font-medium text-(--secondary-text)">
									ر.س
								</span>
							</p>
						</div>
					</div>
				))}
			</div>

			{/* Transactions Table */}
			<div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-(--tertiary-color)/20 bg-(--secondary-color)">
				<div className="px-5 py-4 border-b border-(--tertiary-color)/10 flex items-center justify-between">
					<h3 className="font-main font-semibold text-base text-(--primary-text)">
						المعاملات المالية
					</h3>
					<Button
						size="sm"
						onClick={() => setIsPaymentOpen(true)}
						className="flex items-center gap-1.5 whitespace-nowrap"
					>
						<PiPlus className="w-4 h-4" />
						شحن الرصيد
					</Button>
				</div>

				{transactions.length === 0 ? (
					<div className="flex-1 flex items-center justify-center">
						<p className="text-gray-500 text-lg">
							لا توجد معاملات بعد
						</p>
					</div>
				) : (
					<ReusableDataTable
						data={transactions}
						columns={transactionColumns}
						getRowId={(transaction) => transaction.id}
						totalLabel="معاملة"
						className="min-h-0 flex-1 rounded-none border-0"
					/>
				)}
			</div>

			<PaymentDialog
				isOpen={isPaymentOpen}
				onClose={() => setIsPaymentOpen(false)}
			/>
		</div>
	);
}

export default DashBalance;
