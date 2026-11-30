import { useState } from "react";
import { PiArrowSquareOut, PiEye } from "react-icons/pi";
import { PiCheckCircle, PiXCircle } from "react-icons/pi";
import { useReviewVerificationDocument } from "@/api/hooks/companies/useReviewVerificationDocument";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";

interface VerificationDocument {
	id: string;
	documentType: string;
	fileUrl: string;
	status: string;
	rejectionReason: string | null;
	uploadedAt: string;
}

interface VerificationDocumentsDialogProps {
	documents: VerificationDocument[];
	documentLabels: Record<string, string>;
}

function formatUploadDate(value: string) {
	const date = new Date(value);
	if (Number.isNaN(date.getTime())) return "-";

	return date.toLocaleDateString("ar-EG", {
		year: "numeric",
		month: "short",
		day: "numeric",
	});
}

export function VerificationDocumentsDialog({
	documents,
	documentLabels,
}: VerificationDocumentsDialogProps) {
	const [open, setOpen] = useState(false);
	const [rejectingDocumentId, setRejectingDocumentId] = useState<
		string | null
	>(null);
	const [rejectionReason, setRejectionReason] = useState("");
	const {
		mutate: reviewDocument,
		isLoading: isReviewingDocument,
	} = useReviewVerificationDocument();

	if (documents.length === 0) {
		return (
			<span className="text-xs text-(--secondary-text)">
				لا توجد مستندات
			</span>
		);
	}

	const closeDialog = (nextOpen: boolean) => {
		setOpen(nextOpen);
		if (!nextOpen) {
			setRejectingDocumentId(null);
			setRejectionReason("");
		}
	};

	const submitRejection = (documentId: string) => {
		const reason = rejectionReason.trim();
		if (!reason) return;

		reviewDocument(
			{
				documentId,
				payload: { status: "REJECTED", rejectionReason: reason },
			},
			{
				onSuccess: () => {
					setRejectingDocumentId(null);
					setRejectionReason("");
				},
			},
		);
	};

	return (
		<Dialog open={open} onOpenChange={closeDialog}>
			<DialogTrigger asChild>
				<Button
					type="button"
					variant="outline"
					size="sm"
					aria-label={`عرض مستندات طلب التوثيق (${documents.length})`}
					className="font-main text-(--primary-color)"
				>
					<PiEye className="h-4 w-4" />
					عرض المستندات
				</Button>
			</DialogTrigger>
			<DialogContent
				dir="rtl"
				className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto sm:max-w-5xl"
			>
				<DialogHeader>
					<DialogTitle className="text-right text-(--primary-text)">
						مستندات طلب التوثيق
					</DialogTitle>
					<DialogDescription className="text-right">
						معاينة المستندات المرفقة بهذا الطلب.
					</DialogDescription>
				</DialogHeader>

				<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
					{documents.map((document) => {
						const label =
							documentLabels[document.documentType] ??
							document.documentType;

						return (
							<article
								key={document.id}
								className="min-w-0 rounded-xl border border-(--tertiary-color)/30 bg-(--bg-color)/30 p-3"
							>
								<div className="mb-2 flex items-start justify-between gap-2">
									<div className="min-w-0">
										<h3 className="truncate font-main text-sm font-medium text-(--primary-text)">
											{label}
										</h3>
										<p className="mt-1 text-xs text-(--secondary-text)">
											تاريخ الرفع:{" "}
											{formatUploadDate(
												document.uploadedAt,
											)}
										</p>
									</div>
									<a
										href={document.fileUrl}
										target="_blank"
										rel="noopener noreferrer"
										aria-label={`فتح ${label} في نافذة جديدة`}
										className="shrink-0 rounded-md p-1.5 text-(--primary-color) transition hover:bg-(--primary-color)/10"
									>
										<PiArrowSquareOut className="h-4 w-4" />
									</a>
								</div>
								<div className="aspect-[4/3] overflow-hidden rounded-lg border border-(--tertiary-color)/30 bg-white">
									<iframe
										src={document.fileUrl}
										title={`معاينة ${label}`}
										loading="lazy"
										className="h-full w-full border-0"
									/>
								</div>
								{document.status === "PENDING" ? (
									<div className="mt-3 space-y-3">
										<div className="flex gap-2">
											<Button
												type="button"
												size="sm"
												onClick={() =>
													reviewDocument({
														documentId: document.id,
														payload: {
															status: "VERIFIED",
														},
													})
												}
												disabled={isReviewingDocument}
												className="flex-1"
											>
												<PiCheckCircle />
												اعتماد
											</Button>
											<Button
												type="button"
												size="sm"
												variant="destructive"
												onClick={() => {
													setRejectingDocumentId(
														document.id,
													);
													setRejectionReason("");
												}}
												disabled={isReviewingDocument}
												className="flex-1"
											>
												<PiXCircle />
												رفض
											</Button>
										</div>
										{rejectingDocumentId ===
											document.id && (
											<div className="space-y-2">
												<label
													htmlFor={`rejection-reason-${document.id}`}
													className="font-main text-sm text-(--primary-text)"
												>
													سبب الرفض
												</label>
												<textarea
													id={`rejection-reason-${document.id}`}
													value={rejectionReason}
													onChange={(event) =>
														setRejectionReason(
															event.target.value,
														)
													}
													rows={3}
													maxLength={1000}
													className="w-full resize-y rounded-lg border border-(--tertiary-color) bg-(--bg-color)/25 p-2 font-main text-sm text-(--primary-text) outline-none focus:border-(--primary-color)"
												/>
												<div className="flex justify-end gap-2">
													<Button
														type="button"
														size="sm"
														variant="outline"
														onClick={() => {
															setRejectingDocumentId(
																null,
															);
															setRejectionReason(
																"",
															);
														}}
														disabled={
															isReviewingDocument
														}
													>
														إلغاء
													</Button>
													<Button
														type="button"
														size="sm"
														variant="destructive"
														onClick={() =>
															submitRejection(
																document.id,
															)
														}
														disabled={
															isReviewingDocument ||
															!rejectionReason.trim()
														}
													>
														تأكيد الرفض
													</Button>
												</div>
											</div>
										)}
									</div>
								) : (
									<div className="mt-3 space-y-1">
										<p className="font-main text-sm text-(--primary-text)">
											{document.status === "VERIFIED"
												? "تم اعتماد المستند"
												: document.status === "REJECTED"
													? "تم رفض المستند"
													: document.status}
										</p>
										{document.rejectionReason && (
											<p className="text-xs text-(--secondary-text)">
												سبب الرفض:{" "}
												{document.rejectionReason}
											</p>
										)}
									</div>
								)}
							</article>
						);
					})}
				</div>
			</DialogContent>
		</Dialog>
	);
}
