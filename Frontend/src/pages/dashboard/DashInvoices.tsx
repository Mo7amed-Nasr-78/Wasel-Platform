import { useInvoices } from "@/api/hooks/invoices/useInvoices";
import Loader from "@/components/Loader";
import type { ColumnDef } from "@tanstack/react-table";
import type { Invoice } from "@/shared/interfaces/Interfaces";
import { PiCoins, PiReceipt, PiWarningCircle } from "react-icons/pi";
import DashHeader from "./components/DashHeader";
import { ReusableDataTable } from "./components/ReusableDataTable";

const statusLabels: Record<string, { label: string; className: string }> = {
	PENDING: { label: "معلقة", className: "bg-yellow-100 text-yellow-700" },
	PAID: { label: "مدفوعة", className: "bg-green-100 text-green-700" },
	RELEASED: { label: "تم التحويل", className: "bg-blue-100 text-blue-700" },
	CANCELLED: { label: "ملغاة", className: "bg-red-100 text-red-700" },
};

const paymentMethodLabels: Record<string, string> = {
	ON_DELIVER: "عند التسليم",
	ONLINE: "إلكتروني",
};

function formatAmount(value: string) {
	return Number(value || 0).toLocaleString("ar-SA", {
		minimumFractionDigits: 0,
		maximumFractionDigits: 2,
	});
}

function formatDate(value: string) {
	if (!value) return "-";
	return new Date(value).toLocaleDateString("ar-SA", {
		year: "numeric",
		month: "short",
		day: "numeric",
	});
}

const invoiceColumns: ColumnDef<Invoice>[] = [
	{
		accessorKey: "id",
		header: "رقم الفاتورة",
		cell: ({ row }) => (
			<span className="font-mono text-xs text-(--secondary-text)">
				{row.original.id.slice(0, 8)}
			</span>
		),
	},
	{
		accessorKey: "shipmentId",
		header: "رقم الشحنة",
		cell: ({ row }) => (
			<span className="font-mono text-xs text-(--secondary-text)">
				{row.original.shipmentId.slice(0, 8)}
			</span>
		),
	},
	{
		accessorKey: "amount",
		header: "المبلغ",
		cell: ({ row }) => (
			<span className="font-main font-semibold text-(--primary-text)">
				{formatAmount(row.original.amount)} ر.س
			</span>
		),
	},
	{
		accessorKey: "carrierAmount",
		header: "مبلغ الناقل",
		cell: ({ row }) => (
			<span className="font-main font-semibold text-(--primary-text)">
				{formatAmount(row.original.carrierAmount)} ر.س
			</span>
		),
	},
	{
		accessorKey: "paymentMethod",
		header: "طريقة الدفع",
		cell: ({ row }) => (
			<span className="font-main text-(--secondary-text)">
				{paymentMethodLabels[row.original.paymentMethod] ||
					row.original.paymentMethod}
			</span>
		),
	},
	{
		accessorKey: "issuedAt",
		header: "تاريخ الإصدار",
		cell: ({ row }) => (
			<span className="font-main text-(--secondary-text)">
				{formatDate(row.original.issuedAt)}
			</span>
		),
	},
	{
		accessorKey: "status",
		header: "الحالة",
		cell: ({ row }) => {
			const status = statusLabels[row.original.status] || {
				label: row.original.status,
				className: "bg-gray-100 text-gray-700",
			};

			return (
				<span
					className={`rounded-full px-2.5 py-1 text-xs font-medium ${status.className}`}
				>
					{status.label}
				</span>
			);
		},
	},
];

function DashInvoices() {
	const { data, isLoading, error } = useInvoices();
	const responseData = data?.data as
		| Invoice[]
		| { data?: Invoice[] }
		| undefined;
	const invoices = Array.isArray(responseData)
		? responseData
		: responseData?.data || [];
	const totalAmount = invoices.reduce(
		(total, invoice) => total + Number(invoice.amount || 0),
		0,
	);
	const stats = [
		{
			label: "إجمالي الفواتير",
			value: invoices.length.toLocaleString("ar-SA"),
			icon: PiReceipt,
			iconClass: "bg-(--primary-color)/10 text-(--primary-color)",
			valueClass: "text-(--primary-text)",
		},
		{
			label: "قيمة الفواتير",
			value: `${formatAmount(String(totalAmount))} ر.س`,
			icon: PiCoins,
			iconClass: "bg-green-100 text-green-600",
			valueClass: "text-green-600",
		},
	];

	if (isLoading) {
		return <Loader />;
	}

	if (error) {
		return (
			<div className="flex h-full flex-col items-center justify-center gap-3">
				<PiWarningCircle className="text-4xl text-red-500" />
				<p className="font-main text-lg text-red-500">
					حدث خطأ أثناء تحميل الفواتير
				</p>
			</div>
		);
	}

	return (
		<div className="flex h-full w-full flex-col overflow-hidden">
			<DashHeader title="الفواتير" />

			<div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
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
								className={`truncate font-main text-lg font-bold leading-tight ${valueClass}`}
							>
								{value}
							</p>
						</div>
					</div>
				))}
			</div>

			{invoices.length === 0 ? (
				<div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 rounded-xl border border-(--tertiary-color)/20 bg-(--secondary-color) p-8">
					<PiReceipt className="text-5xl text-(--tertiary-color)" />
					<p className="font-main text-lg text-(--secondary-text)">
						لا توجد فواتير حتى الآن
					</p>
				</div>
			) : (
				<ReusableDataTable
					data={invoices}
					columns={invoiceColumns}
					getRowId={(invoice) => invoice.id}
					totalLabel="فاتورة"
				/>
			)}
		</div>
	);
}

export default DashInvoices;
