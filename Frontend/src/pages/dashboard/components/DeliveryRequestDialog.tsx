import type { CreateDeliveryRequestPayload } from "@/api/services/shipments.service";
import { useRequestDelivery } from "@/api/hooks/shipments/useRequestDelivery";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { ReactElement, FormEvent } from "react";
import { useState } from "react";
import toast from "react-hot-toast";

interface DeliveryRequestDialogProps {
	shipmentId: string | undefined;
	children: ReactElement;
}

function isHttpUrl(value: string) {
	try {
		const url = new URL(value);
		return (
			(url.protocol === "http:" || url.protocol === "https:") &&
			Boolean(url.hostname)
		);
	} catch {
		return false;
	}
}

function 	DeliveryRequestDialog({
	shipmentId,
	children,
}: DeliveryRequestDialogProps) {
	const [isOpen, setIsOpen] = useState(false);
	const [note, setNote] = useState("");
	const [proofUrl, setProofUrl] = useState("");
	const { mutate: requestDelivery, isPending } =
		useRequestDelivery(shipmentId);

	const resetForm = () => {
		setNote("");
		setProofUrl("");
	};

	const handleOpenChange = (open: boolean) => {
		if (isPending && !open) return;
		setIsOpen(open);
		if (!open) resetForm();
	};

	const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();

		const trimmedNote = note.trim();
		const trimmedProofUrl = proofUrl.trim();
		if (note.length > 2000) {
			toast.error("يجب ألا تتجاوز الملاحظة 2000 حرف");
			return;
		}
		if (trimmedProofUrl.length > 2048) {
			toast.error("رابط الإثبات طويل جدًا");
			return;
		}
		if (trimmedProofUrl && !isHttpUrl(trimmedProofUrl)) {
			toast.error("أدخل رابط إثبات صحيحًا يبدأ بـ http أو https");
			return;
		}

		const payload: CreateDeliveryRequestPayload = {};
		if (trimmedNote) payload.note = trimmedNote;
		if (trimmedProofUrl) payload.proofUrl = trimmedProofUrl;

		requestDelivery(payload, {
			onSuccess: () => {
				setIsOpen(false);
				resetForm();
			},
		});
	};

	return (
		<Dialog open={isOpen} onOpenChange={handleOpenChange}>
			<DialogTrigger asChild>{children}</DialogTrigger>
			<DialogContent
				className="max-w-lg [&>button]:left-4 [&>button]:right-auto"
				dir="rtl"
			>
				<DialogHeader>
					<DialogTitle>طلب تأكيد تسليم الحمولة</DialogTitle>
					<DialogDescription>
						أرسل الطلب إلى مالك الشحنة للمراجعة. يمكنك إضافة
						ملاحظة ورابط إثبات اختياريين.
					</DialogDescription>
				</DialogHeader>

				<form onSubmit={handleSubmit} className="space-y-4">
					<div className="space-y-2">
						<label
							htmlFor="delivery-request-note"
							className="font-main font-medium text-(--primary-text)"
						>
							ملاحظة (اختياري)
						</label>
						<textarea
							id="delivery-request-note"
							value={note}
							onChange={(event) =>
								setNote(event.target.value)
							}
							maxLength={2000}
							rows={4}
							className="w-full resize-y rounded-md border border-(--tertiary-color) bg-transparent px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-(--primary-color)"
							placeholder="أضف تفاصيل التسليم"
						/>
						<p className="text-xs text-(--tertiary-color)">
							{note.length}/2000
						</p>
					</div>

					<div className="space-y-2">
						<label
							htmlFor="delivery-request-proof-url"
							className="font-main font-medium text-(--primary-text)"
						>
							رابط إثبات التسليم (اختياري)
						</label>
						<Input
							id="delivery-request-proof-url"
							type="url"
							inputMode="url"
							value={proofUrl}
							onChange={(event) =>
								setProofUrl(event.target.value)
							}
							maxLength={2048}
							placeholder="https://example.com/proof"
						/>
					</div>

					<DialogFooter className="gap-2">
						<Button
							type="button"
							variant="outline"
							onClick={() => handleOpenChange(false)}
							disabled={isPending}
						>
							إلغاء
						</Button>
						<Button
							type="submit"
							disabled={isPending || !shipmentId}
						>
							{isPending
								? "جارٍ إرسال الطلب..."
								: "إرسال الطلب"}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}

export default DeliveryRequestDialog;
