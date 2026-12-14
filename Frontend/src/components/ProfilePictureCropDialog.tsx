import { useEffect, useRef, useState, type PointerEvent } from "react";
import toast from "react-hot-toast";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface CropLayout {
	viewportSize: number;
	imageWidth: number;
	imageHeight: number;
	left: number;
	top: number;
}

interface ProfilePictureCropDialogProps {
	file: File | null;
	onClose: () => void;
	onApply: (file: File) => void;
}

function clampOffset(offset: number, imageSize: number, viewportSize: number) {
	return Math.min(0, Math.max(viewportSize - imageSize, offset));
}

function ProfilePictureCropDialog({
	file,
	onClose,
	onApply,
}: ProfilePictureCropDialogProps) {
	const viewportRef = useRef<HTMLDivElement>(null);
	const imageRef = useRef<HTMLImageElement>(null);
	const dragStartRef = useRef<{
		pointerX: number;
		pointerY: number;
		left: number;
		top: number;
	} | null>(null);
	const [imageUrl, setImageUrl] = useState<string | null>(null);
	const [layout, setLayout] = useState<CropLayout | null>(null);
	const [zoom, setZoom] = useState(1);
	const [isApplying, setIsApplying] = useState(false);

	useEffect(() => {
		if (!file) {
			setImageUrl(null);
			setLayout(null);
			return;
		}

		const url = URL.createObjectURL(file);
		setImageUrl(url);
		setLayout(null);
		setZoom(1);
		return () => URL.revokeObjectURL(url);
	}, [file]);

	const handleImageLoad = () => {
		const image = imageRef.current;
		const viewportSize = viewportRef.current?.clientWidth;
		if (!image || !viewportSize) return;

		const scale = Math.max(
			viewportSize / image.naturalWidth,
			viewportSize / image.naturalHeight,
		);
		const imageWidth = image.naturalWidth * scale;
		const imageHeight = image.naturalHeight * scale;

		setLayout({
			viewportSize,
			imageWidth,
			imageHeight,
			left: (viewportSize - imageWidth) / 2,
			top: (viewportSize - imageHeight) / 2,
		});
	};

	const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
		if (!layout) return;
		event.preventDefault();
		event.currentTarget.setPointerCapture(event.pointerId);
		dragStartRef.current = {
			pointerX: event.clientX,
			pointerY: event.clientY,
			left: layout.left,
			top: layout.top,
		};
	};

	const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
		const dragStart = dragStartRef.current;
		if (!dragStart || !layout) return;

		setLayout((current) => {
			if (!current) return current;
			return {
				...current,
				left: clampOffset(
					dragStart.left + event.clientX - dragStart.pointerX,
					current.imageWidth * zoom,
					current.viewportSize,
				),
				top: clampOffset(
					dragStart.top + event.clientY - dragStart.pointerY,
					current.imageHeight * zoom,
					current.viewportSize,
				),
			};
		});
	};

	const handlePointerUp = () => {
		dragStartRef.current = null;
	};

	const handleZoomChange = (nextZoom: number) => {
		if (layout) {
			const center = layout.viewportSize / 2;
			const currentWidth = layout.imageWidth * zoom;
			const currentHeight = layout.imageHeight * zoom;
			const nextWidth = layout.imageWidth * nextZoom;
			const nextHeight = layout.imageHeight * nextZoom;
			const centerX = (center - layout.left) / currentWidth;
			const centerY = (center - layout.top) / currentHeight;

			setLayout({
				...layout,
				left: clampOffset(
					center - centerX * nextWidth,
					nextWidth,
					layout.viewportSize,
				),
				top: clampOffset(
					center - centerY * nextHeight,
					nextHeight,
					layout.viewportSize,
				),
			});
		}
		setZoom(nextZoom);
	};

	const handleApply = async () => {
		const image = imageRef.current;
		if (!file || !image || !layout) return;

		setIsApplying(true);
		try {
			const canvas = document.createElement("canvas");
			const outputSize = 512;
			canvas.width = outputSize;
			canvas.height = outputSize;
			const context = canvas.getContext("2d");
			if (!context) {
				throw new Error("Could not create an image canvas.");
			}

			const renderedWidth = layout.imageWidth * zoom;
			const renderedHeight = layout.imageHeight * zoom;
			const sourceX = (-layout.left / renderedWidth) * image.naturalWidth;
			const sourceY = (-layout.top / renderedHeight) * image.naturalHeight;
			const sourceWidth =
				(layout.viewportSize / renderedWidth) * image.naturalWidth;
			const sourceHeight =
				(layout.viewportSize / renderedHeight) * image.naturalHeight;

			context.drawImage(
				image,
				sourceX,
				sourceY,
				sourceWidth,
				sourceHeight,
				0,
				0,
				outputSize,
				outputSize,
			);

			const requestedType = file.type || "image/png";
			const blob = await new Promise<Blob>((resolve, reject) => {
				canvas.toBlob(
					(result) =>
						result
							? resolve(result)
							: reject(new Error("Could not export the cropped image.")),
					requestedType,
					0.92,
				);
			});
			const extension = blob.type.split("/")[1]?.replace("jpeg", "jpg") || "png";
			const name = file.name.replace(/\.[^.]+$/, "") || "profile-picture";
			onApply(
				new File([blob], `${name}-cropped.${extension}`, {
					type: blob.type,
					lastModified: Date.now(),
				}),
			);
		} catch {
			toast.error("تعذر تجهيز الصورة. يرجى اختيار صورة أخرى.");
		} finally {
			setIsApplying(false);
		}
	};

	return (
		<Dialog
			open={!!file}
			onOpenChange={(open) => {
				if (!open) onClose();
			}}
		>
			<DialogContent className="max-w-md">
				<DialogHeader>
					<DialogTitle className="text-center text-(--primary-text)">
						قص وتخصيص الصورة
					</DialogTitle>
					<DialogDescription className="text-center">
						حرّك الصورة لتحديد الجزء المطلوب، أو استخدم شريط التكبير.
					</DialogDescription>
				</DialogHeader>
				<div className="flex flex-col items-center gap-5">
					<div
						ref={viewportRef}
						className="relative aspect-square w-full max-w-72 touch-none overflow-hidden rounded-xl border border-border bg-black"
						onPointerDown={handlePointerDown}
						onPointerMove={handlePointerMove}
						onPointerUp={handlePointerUp}
						onPointerCancel={handlePointerUp}
					>
						{imageUrl && (
							<img
								ref={imageRef}
								src={imageUrl}
								alt="معاينة قص الصورة"
								onLoad={handleImageLoad}
								onError={() => toast.error("تعذر فتح الصورة المحددة.")}
								draggable={false}
								className="pointer-events-none absolute max-w-none select-none"
								style={
									layout
										? {
												width: layout.imageWidth * zoom,
												height: layout.imageHeight * zoom,
												left: layout.left,
												top: layout.top,
											}
										: { visibility: "hidden" }
								}
							/>
						)}
					</div>
					<label className="w-full text-sm text-(--primary-text)">
						التكبير
						<input
							type="range"
							min="1"
							max="3"
							step="0.01"
							value={zoom}
							onChange={(event) =>
								handleZoomChange(Number(event.target.value))
							}
							disabled={!layout || isApplying}
							className="mt-2 w-full accent-(--primary-color)"
						/>
					</label>
					<div className="flex w-full justify-end gap-3">
						<Button
							type="button"
							variant="outline"
							onClick={onClose}
							disabled={isApplying}
						>
							إلغاء
						</Button>
						<Button
							type="button"
							onClick={handleApply}
							disabled={!layout || isApplying}
						>
							{isApplying ? "جارٍ تجهيز الصورة..." : "اعتماد الصورة"}
						</Button>
					</div>
				</div>
			</DialogContent>
		</Dialog>
	);
}

export default ProfilePictureCropDialog;
