import { useState, type ChangeEvent } from "react";
import toast from "react-hot-toast";
import { PiArrowSquareOut, PiFileArrowUpLight } from "react-icons/pi";
import { useCurrentVerificationOrder } from "@/api/hooks/companies/useCurrentVerificationOrder";
import { useReplaceVerificationDocument } from "@/api/hooks/companies/useReplaceVerificationDocument";
import type { VerificationDocument } from "@/api/services/companies.service";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const documentLabels: Record<string, string> = {
	COMMERCIAL_REGISTER: "السجل التجاري",
	TAX_CERTIFICATE: "الشهادة الضريبية",
	ADDRESS_PROOF: "إثبات العنوان",
	BANK_DETAILS: "بيانات الحساب البنكي",
};

const statusLabels: Record<string, string> = {
	PENDING: "قيد المراجعة",
	VERIFIED: "معتمد",
	REJECTED: "مرفوض",
	APPROVED: "معتمد",
};

interface CompanyVerificationStatusDialogProps {
	isOpen: boolean;
	onClose: () => void;
}

function CompanyVerificationStatusDialog({
	isOpen,
	onClose,
}: CompanyVerificationStatusDialogProps) {
	const { data: response, isLoading } = useCurrentVerificationOrder(isOpen);
	const { mutate: replaceDocument, isLoading: isReplacing } =
		useReplaceVerificationDocument();
	const [selectedFiles, setSelectedFiles] = useState<Record<string, File>>(
		{},
	);

	const order = response?.data ?? null;

	const handleFileChange = (
		documentId: string,
		event: ChangeEvent<HTMLInputElement>,
	) => {
		const file = event.target.files?.[0];
		if (!file) return;
		if (file.size > MAX_FILE_SIZE) {
			toast.error("يجب ألا يتجاوز حجم الملف 5 ميجابايت");
			return;
		}
		setSelectedFiles((current) => ({ ...current, [documentId]: file }));
	};

	const replaceRejectedDocument = (document: VerificationDocument) => {
		const file = selectedFiles[document.id];
		if (!file) {
			toast.error("يرجى اختيار المستند البديل أولاً");
			return;
		}

		replaceDocument(
			{ documentId: document.id, file },
			{
				onSuccess: () => {
					setSelectedFiles((current) => {
						const next = { ...current };
						delete next[document.id];
						return next;
					});
				},
			},
		);
	};

	return (
		<Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
			<DialogContent
				dir="rtl"
				className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto sm:max-w-5xl"
			>
				<DialogHeader>
					<DialogTitle className="text-right text-(--primary-text)">
						مستندات طلب التوثيق
					</DialogTitle>
					<DialogDescription className="text-right">
						معاينة المستندات وحالة مراجعة طلب توثيق
						شركتك.
					</DialogDescription>
				</DialogHeader>

				{isLoading ? (
					<p className="py-10 text-center text-sm text-(--secondary-text)">
						جارٍ تحميل طلب التوثيق...
					</p>
				) : !order ? (
					<p className="py-10 text-center text-sm text-(--secondary-text)">
						لا يوجد طلب توثيق حالي.
					</p>
				) : (
					<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
						{order.verificationDocuments.map(
							(document) => {
								const label =
									documentLabels[
										document
											.documentType
									] ??
									document.documentType;
								const selectedFile =
									selectedFiles[
										document.id
									];

								return (
									<article
										key={document.id}
										className="min-w-0 rounded-xl border border-(--tertiary-color)/30 bg-(--bg-color)/30 p-3"
									>
										<div className="mb-2 flex items-start justify-between gap-2">
											<div className="min-w-0">
												<h3 className="truncate text-sm font-semibold text-(--primary-text)">
													{
														label
													}
												</h3>
												<p
													className={`mt-1 text-xs ${
														document.status ===
														"REJECTED"
															? "text-red-600"
															: document.status ===
																  "VERIFIED"
																? "text-emerald-600"
																: "text-amber-600"
													}`}
												>
													{statusLabels[
														document
															.status
													] ??
														document.status}
												</p>
											</div>
											<a
												href={
													document.fileUrl
												}
												target="_blank"
												rel="noopener noreferrer"
												className="shrink-0 rounded-md p-1.5 text-(--primary-color) hover:bg-(--primary-color)/10"
											>
												<PiArrowSquareOut className="h-4 w-4" />
											</a>
										</div>

										<div className="aspect-4/3 overflow-hidden rounded-lg border border-(--tertiary-color)/30 bg-white">
											<iframe
												src={
													document.fileUrl
												}
												title={`معاينة ${label}`}
												loading="lazy"
												className="h-full w-full border-0"
											/>
										</div>

										{document.status ===
											"REJECTED" && (
											<div className="mt-3 space-y-3">
												{document.rejectionReason && (
													<p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
														سبب
														الرفض:{" "}
														{
															document.rejectionReason
														}
													</p>
												)}
												<label className="block rounded-lg border border-dashed border-(--tertiary-color) p-3 text-center text-xs text-(--secondary-text)">
													<input
														type="file"
														name="file"
														accept=".pdf,.png,.jpg,.jpeg"
														onChange={(
															event,
														) =>
															handleFileChange(
																document.id,
																event,
															)
														}
														className="hidden"
													/>
													{selectedFile?.name ??
														"اختر مستنداً بديلاً"}
												</label>
												<Button
													type="button"
													className="w-full"
													disabled={
														!selectedFile ||
														isReplacing
													}
													onClick={() =>
														replaceRejectedDocument(
															document,
														)
													}
												>
													<PiFileArrowUpLight />
													{isReplacing
														? "جارٍ الاستبدال..."
														: "استبدال المستند"}
												</Button>
											</div>
										)}
									</article>
								);
							},
						)}
					</div>
				)}
			</DialogContent>
		</Dialog>
	);
}

export default CompanyVerificationStatusDialog;
