import { useState, type ChangeEvent, type FormEvent } from "react";
import { PiFileArrowUpLight } from "react-icons/pi";
import toast from "react-hot-toast";
import FileUploadField from "@/components/FileUploadField";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { useCreateVerificationOrder } from "@/api/hooks/companies/useCreateVerificationOrder";

interface CompanyVerificationDialogProps {
	isOpen: boolean;
	onClose: () => void;
}

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const documentFields = [
	{ name: "COMMERCIAL_REGISTER", label: "السجل التجاري" },
	{ name: "TAX_CERTIFICATE", label: "الشهادة الضريبية" },
	{ name: "ADDRESS_PROOF", label: "إثبات العنوان" },
	{ name: "BANK_DETAILS", label: "بيانات الحساب البنكي" },
] as const;

type DocumentName = (typeof documentFields)[number]["name"];
type VerificationDocuments = Record<DocumentName, File | null>;

function isDocumentName(name: string): name is DocumentName {
	return documentFields.some((field) => field.name === name);
}

const initialDocuments: VerificationDocuments = {
	COMMERCIAL_REGISTER: null,
	TAX_CERTIFICATE: null,
	ADDRESS_PROOF: null,
	BANK_DETAILS: null,
};

function CompanyVerificationDialog({
	isOpen,
	onClose,
}: CompanyVerificationDialogProps) {
	const { mutate, isPending } = useCreateVerificationOrder();
	const [documents, setDocuments] =
		useState<VerificationDocuments>(initialDocuments);

	const handleClose = () => {
		setDocuments(initialDocuments);
		onClose();
	};

	const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
		const file = event.target.files?.[0];
		if (!file) return;

		if (file.size > MAX_FILE_SIZE) {
			toast.error("يجب ألا يتجاوز حجم كل ملف 5 ميجابايت");
			return;
		}

		const name = event.target.name;
		if (!isDocumentName(name)) return;

		setDocuments((current) => ({ ...current, [name]: file }));
	};

	const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();

		const missingDocument = documentFields.find(
			({ name }) => !documents[name],
		);
		if (missingDocument) {
			toast.error(`يرجى رفع ${missingDocument.label}`);
			return;
		}

		const formData = new FormData();
		documentFields.forEach(({ name }) => {
			const file = documents[name];
			if (file) formData.append(name, file);
		});

		mutate(formData, {
			onSuccess: handleClose,
		});
	};

	return (
		<Dialog
			open={isOpen}
			onOpenChange={(open) => {
				if (!open) handleClose();
			}}
		>
			<DialogContent
				className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto sm:max-w-2xl"
				dir="rtl"
			>
				<DialogHeader>
					<DialogTitle className="text-right text-(--primary-text)">
						توثيق الشركة
					</DialogTitle>
					<DialogDescription className="text-right">
						ارفع المستندات التالية لإرسال طلب توثيق الشركة.
					</DialogDescription>
				</DialogHeader>

				<form onSubmit={handleSubmit} className="space-y-5">
					<div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
						{documentFields.map(({ name, label }) => (
							<FileUploadField
								key={name}
								label={label}
								name={name}
								file={documents[name]}
								onChange={handleFileChange}
								onClear={() =>
									setDocuments((current) => ({
										...current,
										[name]: null,
									}))
								}
								disabled={isPending}
								accept=".pdf,.png,.jpg,.jpeg"
							/>
						))}
					</div>

					<div className="flex justify-end gap-3">
						<Button
							type="button"
							variant="outline"
							onClick={handleClose}
							disabled={isPending}
						>
							إلغاء
						</Button>
						<Button type="submit" disabled={isPending}>
							<PiFileArrowUpLight className="h-5 w-5" />
							{isPending
								? "جارٍ إرسال الطلب..."
								: "إرسال طلب التوثيق"}
						</Button>
					</div>
				</form>
			</DialogContent>
		</Dialog>
	);
}

export default CompanyVerificationDialog;
