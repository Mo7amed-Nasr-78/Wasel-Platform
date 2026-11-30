import { useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { PiShieldCheck } from "react-icons/pi";
import { Button } from "@/components/ui/button";
import { useVerifyCompany } from "@/api/hooks/companies/useVerifyCompany";
import { VerificationDocumentsDialog } from "./VerificationDocumentsDialog";
import ConfirmationDialog from "./ConfirmationDialog";
import { ReusableDataTable } from "./ReusableDataTable";

interface VerificationDocument {
	id: string;
	documentType: string;
	fileUrl: string;
	status: string;
	rejectionReason: string | null;
	uploadedAt: string;
}

export interface VerificationOrder {
	id: string;
	status: string;
	createdAt: string;
	company: {
		id: string;
		companyName: string | null;
		companyType: string | null;
		companyVerificationStatus: string;
		user: {
			email: string;
			profile: {
				username: string;
				first_name: string | null;
				last_name: string | null;
				phone: string | null;
			} | null;
		};
	};
	verificationDocuments: VerificationDocument[];
}

const orderStatusLabels: Record<
	string,
	{ label: string; className: string }
> = {
	PENDING: { label: "قيد المراجعة", className: "bg-yellow-100 text-yellow-700" },
	APPROVED: { label: "مقبول", className: "bg-green-100 text-green-700" },
	REJECTED: { label: "مرفوض", className: "bg-red-100 text-red-700" },
};

const documentLabels: Record<string, string> = {
	COMMERCIAL_REGISTER: "السجل التجاري",
	TAX_CERTIFICATE: "الشهادة الضريبية",
	ADDRESS_PROOF: "إثبات العنوان",
	BANK_DETAILS: "بيانات البنك",
};

function formatDate(value: string) {
	const date = new Date(value);
	if (Number.isNaN(date.getTime())) return "-";

	return date.toLocaleDateString("ar-EG", {
		year: "numeric",
		month: "short",
		day: "numeric",
	});
}

interface VerificationOrdersDataTableProps {
	orders: VerificationOrder[];
}

function VerifyCompanyAction({
	companyId,
	companyName,
}: {
	companyId: string;
	companyName: string | null;
}) {
	const [isConfirmationOpen, setIsConfirmationOpen] = useState(false);
	const { mutate: verifyCompany, isLoading } = useVerifyCompany();

	return (
		<>
			<Button
				type="button"
				size="sm"
				variant="outline"
				onClick={() => setIsConfirmationOpen(true)}
				className="font-main whitespace-nowrap text-(--primary-color)"
			>
				<PiShieldCheck />
				توثيق الشركة
			</Button>
			<ConfirmationDialog
				isOpen={isConfirmationOpen}
				onClose={() => setIsConfirmationOpen(false)}
				onConfirm={() =>
					verifyCompany(companyId, {
						onSuccess: () => setIsConfirmationOpen(false),
					})
				}
				title="تأكيد توثيق الشركة"
				description={`هل أنت متأكد من توثيق شركة ${companyName || "هذه الشركة"}؟`}
				confirmLabel="توثيق الشركة"
				loadingLabel="جارٍ التوثيق..."
				isLoading={isLoading}
			/>
		</>
	);
}

export function VerificationOrdersDataTable({
	orders,
}: VerificationOrdersDataTableProps) {
	const columns = useMemo<ColumnDef<VerificationOrder>[]>(
		() => [
			{
				id: "company",
				header: "الشركة",
				cell: ({ row }) => (
					<>
						<p className="font-main text-sm font-medium text-(--primary-text)">
							{row.original.company.companyName || "-"}
						</p>
						<p className="mt-1 text-xs text-(--secondary-text)">
							{row.original.company.companyType || "-"}
						</p>
					</>
				),
			},
			{
				id: "owner",
				header: "المسؤول",
				cell: ({ row }) => {
					const { profile } = row.original.company.user;
					const ownerName =
						[profile?.first_name, profile?.last_name]
							.filter((name): name is string => Boolean(name))
							.join(" ") ||
						profile?.username ||
						"-";

					return (
						<>
							<p className="font-main text-sm text-(--primary-text)">
								{ownerName}
							</p>
							<p className="mt-1 text-xs text-(--secondary-text)">
								{row.original.company.user.email || "-"}
							</p>
						</>
					);
				},
			},
			{
				accessorKey: "createdAt",
				header: "تاريخ الطلب",
				cell: ({ row }) => (
					<span className="text-sm text-(--secondary-text)">
						{formatDate(row.original.createdAt)}
					</span>
				),
			},
			{
				accessorKey: "status",
				header: "الحالة",
				cell: ({ row }) => {
					const status = orderStatusLabels[row.original.status] ?? {
						label: row.original.status,
						className: "bg-gray-100 text-gray-700",
					};

					return (
						<span
							className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${status.className}`}
						>
							{status.label}
						</span>
					);
				},
			},
			{
				id: "companyVerification",
				header: "توثيق الشركة",
				cell: ({ row }) =>
					row.original.company.companyVerificationStatus ===
					"VERIFIED" ? (
						<span className="inline-flex whitespace-nowrap rounded-full bg-green-100 px-2.5 py-1 text-xs font-medium text-green-700">
							موثقة
						</span>
					) : (
						<VerifyCompanyAction
							companyId={row.original.company.id}
							companyName={row.original.company.companyName}
						/>
					),
			},
			{
				id: "documents",
				header: "المستندات",
				cell: ({ row }) => (
					<VerificationDocumentsDialog
						documents={row.original.verificationDocuments}
						documentLabels={documentLabels}
					/>
				),
			},
		],
		[],
	);

	return (
		<ReusableDataTable
			data={orders}
			columns={columns}
			getRowId={(order) => order.id}
			totalLabel="طلب"
		/>
	);
}
