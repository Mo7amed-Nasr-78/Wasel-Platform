import { useState } from "react";
import { AlertCircle, ArrowDownLeft, ArrowUpRight, Loader2 } from "lucide-react";
import {
	PiArrowDown,
	PiArrowUp,
	PiReceiptLight,
	PiWallet,
} from "react-icons/pi";
import PaymentDialog from "./PaymentDialog";
import { useBalance } from "@/api/hooks/balance/useBalance";
import { useTransactions } from "@/api/hooks/balance/useTransactions";

interface ApiTransaction {
	id: string;
	type: "RECHARGE" | "WITHDRAWAL" | "PAYMENT" | "REFUND" | string;
	amount: string;
	status: "COMPLETED" | "PENDING" | "FAILED" | string;
	description: string | null;
	paymentMethod: string | null;
	createdAt: string;
	walletId: string;
}

const typeConfig: Record<string, { label: string; isCredit: boolean }> = {
	RECHARGE: { label: "شحن محفظة", isCredit: true },
	FEE: { label: "رسوم معالجة", isCredit: false },
	REFUND: { label: "استرداد", isCredit: true },
	PAYMENT: { label: "دفع شحنة", isCredit: false },
	WITHDRAWAL: { label: "سحب رصيد", isCredit: false },
};

const statusConfig: Record<string, { label: string; color: string }> = {
	COMPLETED: {
		label: "مكتملة",
		color: "bg-emerald-50 text-emerald-700 ring-emerald-200",
	},
	PENDING: {
		label: "معلقة",
		color: "bg-amber-50 text-amber-700 ring-amber-200",
	},
	FAILED: {
		label: "فاشلة",
		color: "bg-red-50 text-red-700 ring-red-200",
	},
};

function formatDate(iso: string) {
	const date = new Date(iso);
	if (Number.isNaN(date.getTime())) return "تاريخ غير متاح";

	return date.toLocaleDateString("ar-EG", {
		day: "numeric",
		month: "short",
		year: "numeric",
	});
}

function formatAmount(amount: string | number) {
	const value = typeof amount === "number" ? amount : Number.parseFloat(amount);
	return Number.isNaN(value)
		? String(amount)
		: Math.abs(value).toLocaleString("ar-EG");
}

function BalanceSkeleton() {
	return (
		<div
			aria-label="جارٍ تحميل الرصيد"
			className="relative animate-pulse overflow-hidden rounded-2xl bg-linear-to-br from-[#3b5bdb] to-[#1e3a8a] p-6 shadow-md sm:p-8"
		>
			<div className="relative space-y-5">
				<div className="h-4 w-32 rounded bg-white/20" />
				<div className="h-11 w-52 rounded bg-white/20" />
				<div className="h-4 w-40 rounded bg-white/20" />
			</div>
		</div>
	);
}

function TransactionSkeleton() {
	return (
		<div className="divide-y divide-(--tertiary-color)/20">
			{[1, 2, 3].map((item) => (
				<div
					key={item}
					className="flex animate-pulse items-center justify-between gap-4 px-5 py-5 sm:px-6"
				>
					<div className="flex min-w-0 items-center gap-3">
						<div className="h-11 w-11 shrink-0 rounded-xl bg-(--tertiary-color)/20" />
						<div className="space-y-2">
							<div className="h-3.5 w-36 rounded bg-(--tertiary-color)/20" />
							<div className="h-3 w-24 rounded bg-(--tertiary-color)/15" />
						</div>
					</div>
					<div className="space-y-2">
						<div className="h-4 w-20 rounded bg-(--tertiary-color)/20" />
						<div className="h-4 w-14 rounded bg-(--tertiary-color)/15" />
					</div>
				</div>
			))}
		</div>
	);
}

function ProfileBalance() {
	const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState(false);
	const {
		data: balanceData,
		isLoading: balanceLoading,
		isError: balanceError,
	} = useBalance();
	const {
		data: txData,
		isLoading: txLoading,
		isError: txError,
	} = useTransactions();

	const balance: string | number = balanceData?.data?.data?.balance ?? "0";
	const transactions: ApiTransaction[] =
		txData?.data?.data?.transactions ?? [];
	const total: number = txData?.data?.data?.total ?? 0;

	return (
		<div className="space-y-6">
			<header>
				<p className="text-sm font-semibold text-(--primary-color)">
					إدارة الأموال
				</p>
				<h2 className="mt-1 text-2xl font-bold text-(--primary-text)">
					المحفظة والرصيد
				</h2>
				<p className="mt-1 text-sm text-(--secondary-text)">
					تابع رصيدك ومعاملاتك المالية في مكان واحد.
				</p>
			</header>

			{balanceLoading ? (
				<BalanceSkeleton />
			) : balanceError ? (
				<div
					role="alert"
					className="flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-5"
				>
					<AlertCircle className="h-5 w-5 shrink-0 text-red-500" />
					<p className="text-sm font-medium text-red-700">
						تعذّر تحميل الرصيد، حاول مرة أخرى.
					</p>
				</div>
			) : (
				<section
					aria-label="رصيد المحفظة"
					className="relative overflow-hidden rounded-2xl bg-linear-to-br from-[#3b5bdb] to-[#1e3a8a] p-6 shadow-lg shadow-blue-950/10 sm:p-8"
				>
					<div className="pointer-events-none absolute -right-10 -top-14 h-52 w-52 rounded-full border border-white/10" />
					<div className="pointer-events-none absolute -bottom-20 left-1/3 h-56 w-56 rounded-full border border-white/10" />
					<div className="relative">
						<div className="flex items-center gap-2 text-white/80">
							<span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15">
								<PiWallet className="h-5 w-5" />
							</span>
							<span className="text-sm font-medium">
								الرصيد الإجمالي
							</span>
						</div>
						<div className="mt-6 flex flex-wrap items-baseline gap-x-3 gap-y-1">
							<p className="text-4xl font-bold tracking-tight text-white sm:text-5xl">
								{formatAmount(balance)}
							</p>
							<span className="text-base font-medium text-white/75">
								ر.ص
							</span>
						</div>
						<p className="mt-2 text-sm text-white/65">
							رصيد محفظتك الحالي
						</p>
					</div>
				</section>
			)}

			<section aria-label="إجراءات المحفظة" className="grid gap-3 sm:grid-cols-2">
				<button
					type="button"
					onClick={() => setIsPaymentDialogOpen(true)}
					className="flex min-h-16 items-center gap-3 rounded-2xl bg-(--primary-color) px-5 py-4 text-right text-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--primary-color) focus-visible:ring-offset-2"
				>
					<span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15">
						<PiArrowDown className="h-5 w-5" />
					</span>
					<span>
						<span className="block text-sm font-bold">شحن المحفظة</span>
						<span className="mt-0.5 block text-xs text-white/75">
							أضف رصيداً إلى محفظتك
						</span>
					</span>
				</button>
				<button
					type="button"
					className="flex min-h-16 items-center gap-3 rounded-2xl border border-(--tertiary-color)/40 bg-(--secondary-color) px-5 py-4 text-right text-(--primary-text) shadow-sm transition hover:-translate-y-0.5 hover:border-(--primary-color)/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--primary-color) focus-visible:ring-offset-2"
				>
					<span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-(--bg-color) text-(--primary-color)">
						<PiArrowUp className="h-5 w-5" />
					</span>
					<span>
						<span className="block text-sm font-bold">سحب رصيد</span>
						<span className="mt-0.5 block text-xs text-(--secondary-text)">
							إدارة رصيدك المتاح
						</span>
					</span>
				</button>
			</section>

			<section className="overflow-hidden rounded-2xl border border-(--tertiary-color)/30 bg-(--secondary-color) shadow-sm">
				<div className="flex flex-col gap-2 border-b border-(--tertiary-color)/25 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
					<div className="flex items-center gap-3">
						<span className="flex h-10 w-10 items-center justify-center rounded-xl bg-(--primary-color)/10 text-(--primary-color)">
							<PiReceiptLight className="h-5 w-5" />
						</span>
						<div>
							<h3 className="text-base font-bold text-(--primary-text)">
								سجل المعاملات
							</h3>
							<p className="mt-0.5 text-xs text-(--secondary-text)">
								تفاصيل حركات محفظتك الأخيرة
							</p>
						</div>
					</div>
					{!txLoading && !txError && (
						<span className="w-fit rounded-full bg-(--bg-color) px-3 py-1 text-xs font-semibold text-(--secondary-text)">
							{total.toLocaleString("ar-EG")} معاملة
						</span>
					)}
				</div>

				{txLoading ? (
					<TransactionSkeleton />
				) : txError ? (
					<div
						role="alert"
						className="flex flex-col items-center gap-2 px-5 py-12 text-center"
					>
						<AlertCircle className="h-7 w-7 text-red-500" />
						<p className="text-sm font-medium text-red-600">
							تعذّر تحميل المعاملات.
						</p>
					</div>
				) : transactions.length === 0 ? (
					<div className="flex flex-col items-center px-5 py-12 text-center">
						<span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-(--bg-color) text-(--secondary-text)/60">
							<PiReceiptLight className="h-7 w-7" />
						</span>
						<p className="mt-4 text-sm font-semibold text-(--primary-text)">
							لا توجد معاملات حتى الآن
						</p>
						<p className="mt-1 text-xs text-(--secondary-text)">
							ستظهر هنا تفاصيل عمليات شحن الرصيد والمدفوعات.
						</p>
					</div>
				) : (
					<div className="divide-y divide-(--tertiary-color)/20">
						{transactions.map((transaction) => {
							const type =
								typeConfig[transaction.type] ?? {
									label: transaction.type,
									isCredit: true,
								};
							const status =
								statusConfig[transaction.status] ?? {
									label: transaction.status,
									color:
										"bg-slate-50 text-slate-700 ring-slate-200",
								};

							return (
								<article
									key={transaction.id}
									className="flex items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-(--bg-color)/35 sm:px-6 sm:py-5"
								>
									<div className="flex min-w-0 items-center gap-3">
										<span
											className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
												type.isCredit
													? "bg-emerald-50 text-emerald-700"
													: "bg-rose-50 text-rose-600"
											}`}
										>
											{type.isCredit ? (
												<ArrowDownLeft className="h-5 w-5" />
											) : (
												<ArrowUpRight className="h-5 w-5" />
											)}
										</span>
										<div className="min-w-0">
											<p className="truncate text-sm font-semibold text-(--primary-text)">
												{type.label}
											</p>
											{transaction.description && (
												<p className="mt-0.5 max-w-[240px] truncate text-xs text-(--secondary-text)">
													{transaction.description}
												</p>
											)}
											<p className="mt-1 text-xs text-(--secondary-text)">
												{formatDate(transaction.createdAt)}
											</p>
										</div>
									</div>

									<div className="flex shrink-0 flex-col items-end gap-1.5">
										<p
											className={`text-sm font-bold tabular-nums sm:text-base ${
												type.isCredit
													? "text-emerald-700"
													: "text-rose-600"
											}`}
										>
											{type.isCredit ? "+" : "−"}
											{formatAmount(transaction.amount)} ر.ص
										</p>
										<span
											className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ring-1 ring-inset ${status.color}`}
										>
											{status.label}
										</span>
									</div>
								</article>
							);
						})}
					</div>
				)}
			</section>

			<PaymentDialog
				isOpen={isPaymentDialogOpen}
				onClose={() => setIsPaymentDialogOpen(false)}
			/>
		</div>
	);
}

export default ProfileBalance;
