import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import Main from "@/components/Main";
import Loader from "@/components/Loader";
import FileUploadField from "@/components/FileUploadField";
import ProfilePictureCropDialog from "@/components/ProfilePictureCropDialog";
import { useProps } from "@/components/PropsProvider";
import { useUpdateUser } from "@/api/hooks/user/useUpdateUser";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
	PiUser,
	PiBuildings,
	PiTextAlignLeft,
	PiCaretLeft,
	PiShieldCheck,
	PiArrowSquareOut,
	PiCalendarBlank,
} from "react-icons/pi";
import { useNavigate } from "react-router-dom";
import type { ProfileEditFormState } from "@/shared/types/Types";
import { useCurrentVerificationOrder } from "@/api/hooks/companies/useCurrentVerificationOrder";
import toast from "react-hot-toast";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import dayjs from "dayjs";
import "dayjs/locale/ar";
import { ar } from "date-fns/locale";

const verificationStatusLabels: Record<string, string> = {
	PENDING: "قيد المراجعة",
	VERIFIED: "موثق",
	APPROVED: "معتمد",
	REJECTED: "مرفوض",
};

const verificationDocumentLabels: Record<string, string> = {
	COMMERCIAL_REGISTER: "السجل التجاري",
	TAX_CERTIFICATE: "الشهادة الضريبية",
	ADDRESS_PROOF: "إثبات العنوان",
	BANK_DETAILS: "بيانات الحساب البنكي",
};

export default function ProfileEdit() {
	const { user, isLoading } = useProps();
	const navigate = useNavigate();
	const { mutate: updateUser, isPending } = useUpdateUser();
	const {
		data: verificationOrderResponse,
		isLoading: isVerificationLoading,
	} = useCurrentVerificationOrder(Boolean(user));
	const [formState, setFormState] = useState<ProfileEditFormState>({
		first_name: "",
		last_name: "",
		phone: "",
		bio: "",
		company_name: "",
		dateOfBirth: "",
		gender: "",
		picture: null,
	});
	const [pictureToCrop, setPictureToCrop] = useState<File | null>(null);
	const [isBirthDatePickerOpen, setIsBirthDatePickerOpen] = useState(false);
	const [picturePreviewUrl, setPicturePreviewUrl] = useState<string | null>(
		null,
	);

	useEffect(() => {
		if (!formState.picture) {
			setPicturePreviewUrl(null);
			return;
		}

		const url = URL.createObjectURL(formState.picture);
		setPicturePreviewUrl(url);
		return () => URL.revokeObjectURL(url);
	}, [formState.picture]);

	useEffect(() => {
		if (!user) return;

		setFormState({
			first_name: user.first_name || "",
			last_name: user.last_name || "",
			phone: user.phone || "",
			bio: user.bio || "",
			company_name: user.company_name || "",
			dateOfBirth: user.dateOfBirth || "",
			gender: user.gender || "",
			picture: null,
		});
	}, [user]);

	const handleChange = (
		e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
	) => {
		const { name, value } = e.target;
		setFormState((prev) => ({ ...prev, [name]: value }));
	};

	const selectedBirthDate =
		formState.dateOfBirth && dayjs(formState.dateOfBirth).isValid()
			? dayjs(formState.dateOfBirth).toDate()
			: undefined;

	const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0] ?? null;
		e.target.value = "";
		if (!file) return;
		if (!file.type.startsWith("image/")) {
			toast.error("يرجى اختيار ملف صورة صالح.");
			return;
		}
		setPictureToCrop(file);
	};

	const verificationOrder = verificationOrderResponse?.data ?? null;
	const companyVerificationStatus =
		user?.companyVerificationStatus ||
		(user?.verify ? "VERIFIED" : "PENDING");

	const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
		e.preventDefault();
		if (!user) return;

		const formData = new FormData();
		formData.append("first_name", formState.first_name);
		formData.append("last_name", formState.last_name);
		formData.append("phone", formState.phone);
		formData.append("bio", formState.bio);
		formData.append("company_name", formState.company_name);
		formData.append("dateOfBirth", formState.dateOfBirth);
		formData.append("gender", formState.gender);

		if (formState.picture) {
			formData.append("picture", formState.picture);
		}

		updateUser(formData);
	};

	const handleApplyPictureCrop = (file: File) => {
		setFormState((prev) => ({ ...prev, picture: file }));
		setPictureToCrop(null);
	};

	if (isLoading) {
		return <Loader />;
	}

	if (!user) {
		return (
			<Main>
				<section className="container mx-auto min-h-screen px-4 py-24">
					<div className="rounded-3xl bg-(--secondary-color) p-8 text-center">
						<p className="text-lg text-(--primary-text)">
							لم يتم العثور على بيانات المستخدم.
						</p>
					</div>
				</section>
			</Main>
		);
	}

	return (
		<Main>
			<ProfilePictureCropDialog
				file={pictureToCrop}
				onClose={() => setPictureToCrop(null)}
				onApply={handleApplyPictureCrop}
			/>
			<section className="container flex flex-col gap-6 mx-auto px-4 sm:px-0 min-h-screen pt-28 mb-24">
				{/* Header */}
				<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
					<div>
						<button
							type="button"
							onClick={() =>
								navigate(
									`/profile/${user.username}`,
								)
							}
							className="mb-3 inline-flex items-center gap-1 text-sm text-(--hsecondary-text) transition hover:text-(--primary-color)"
						>
							<PiCaretLeft className="text-base" />
							العودة إلى الملف الشخصي
						</button>
						<h1 className="text-2xl sm:text-3xl font-bold text-(--primary-text)">
							تعديل الملف الشخصي
						</h1>
						<p className="mt-1.5 text-sm text-(--secondary-text)">
							قم بتحديث بياناتك الشخصية ومعلومات
							الحساب.
						</p>
					</div>
					<Button
						type="submit"
						form="profile-edit-form"
						size="lg"
						disabled={isPending}
						className="shrink-0"
					>
						{isPending
							? "جاري الحفظ..."
							: "حفظ التغييرات"}
					</Button>
				</div>

				<form
					id="profile-edit-form"
					onSubmit={handleSubmit}
					className="flex flex-col gap-4 lg:flex-row lg:items-start"
				>
					{/* Main column */}
					<div className="flex-1 min-w-0 space-y-4">
						{/* Personal info */}
						<div className="rounded-2xl border border-border bg-card p-5 sm:p-7 shadow-sm">
							<div className="mb-5 flex items-center gap-2.5">
								<span className="flex h-8 w-8 items-center justify-center rounded-lg bg-(--primary-color)/10 text-(--primary-color)">
									<PiUser className="h-4 w-4" />
								</span>
								<h2 className="text-base font-semibold text-(--primary-text)">
									المعلومات الأساسية
								</h2>
							</div>

							<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
								<div className="sm:col-span-2">
									<label className="mb-1.5 block text-sm font-medium text-(--primary-text)">
										اسم المستخدم
									</label>
									<Input
										name="username"
										value={
											user.username
										}
										disabled
										className="bg-muted/50"
									/>
								</div>
								<div>
									<label className="mb-1.5 block text-sm font-medium text-(--primary-text)">
										الاسم الأول
									</label>
									<Input
										name="first_name"
										value={
											formState.first_name
										}
										onChange={
											handleChange
										}
										placeholder="الاسم الأول"
									/>
								</div>
								<div>
									<label className="mb-1.5 block text-sm font-medium text-(--primary-text)">
										الاسم الأخير
									</label>
									<Input
										name="last_name"
										value={
											formState.last_name
										}
										onChange={
											handleChange
										}
										placeholder="الاسم الأخير"
									/>
								</div>
								<div>
									<label
										htmlFor="gender"
										className="mb-1.5 block text-sm font-medium text-(--primary-text)"
									>
										الجنس
									</label>
									<Select
										value={formState.gender}
										onValueChange={(gender) =>
											setFormState((prev) => ({
												...prev,
												gender,
											}))
										}
										dir="rtl"
									>
										<SelectTrigger
											id="gender"
											className="h-10 w-full rounded-md border border-(--tertiary-color) bg-transparent font-main text-(--primary-text)"
										>
											<SelectValue placeholder="اختر الجنس" />
										</SelectTrigger>
										<SelectContent className="font-main">
											<SelectItem value="ذكر">ذكر</SelectItem>
											<SelectItem value="أنثي">أنثي</SelectItem>
										</SelectContent>
									</Select>
								</div>
								<div>
									<label className="mb-1.5 block text-sm font-medium text-(--primary-text)">
										الهاتف
									</label>
									<Input
										name="phone"
										value={
											formState.phone
										}
										onChange={
											handleChange
										}
										placeholder="رقم الهاتف"
									/>
								</div>
								<div>
									<label
										htmlFor="dateOfBirth"
										className="mb-1.5 block text-sm font-medium text-(--primary-text)"
									>
										تاريخ الميلاد
									</label>
									<Popover
										open={isBirthDatePickerOpen}
										onOpenChange={setIsBirthDatePickerOpen}
									>
										<PopoverTrigger
											id="dateOfBirth"
											className="flex h-10 w-full items-center justify-between rounded-md border border-(--tertiary-color) bg-transparent px-3 text-sm text-(--primary-text) shadow-xs transition-colors hover:bg-(--bg-color)/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--primary-color)/30"
										>
											<span
												className={
													formState.dateOfBirth
														? "text-(--primary-text)"
														: "text-muted-foreground"
												}
											>
												{selectedBirthDate
													? dayjs(selectedBirthDate)
															.locale("ar")
															.format("DD MMMM YYYY")
													: "اختر تاريخ الميلاد"}
											</span>
											<PiCalendarBlank className="h-4 w-4 text-(--secondary-text)" />
										</PopoverTrigger>
										<PopoverContent
											align="start"
											className="w-auto p-0"
										>
											<Calendar
												mode="single"
												selected={selectedBirthDate}
												onSelect={(date) => {
													setFormState((prev) => ({
														...prev,
														dateOfBirth: date
															? dayjs(date).format(
																	"YYYY-MM-DD",
																)
															: "",
													}));
													setIsBirthDatePickerOpen(false);
												}}
												locale={ar}
												dir="rtl"
											/>
										</PopoverContent>
									</Popover>
								</div>
							</div>
						</div>

						{/* Company info */}
						<div className="rounded-2xl border border-border bg-card p-5 sm:p-7 shadow-sm">
							<div className="mb-5 flex items-center gap-2.5">
								<span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-(--primary-color)">
									<PiBuildings className="h-4 w-4" />
								</span>
								<h2 className="text-base font-semibold text-(--primary-text)">
									معلومات الشركة
								</h2>
							</div>

							<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
								<div className="sm:col-span-2">
									<label className="mb-1.5 block text-sm font-medium text-(--primary-text)">
										اسم الشركة
									</label>
									<Input
										name="company_name"
										value={
											formState.company_name
										}
										onChange={
											handleChange
										}
										placeholder="اسم الشركة"
									/>
								</div>
							</div>
						</div>

						{/* Bio */}
						<div className="rounded-2xl border border-border bg-card p-5 sm:p-7 shadow-sm">
							<div className="mb-5 flex items-center gap-2.5">
								<span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-(--primary-color)">
									<PiTextAlignLeft className="h-4 w-4" />
								</span>
								<h2 className="text-base font-semibold text-(--primary-text)">
									نبذة عنك
								</h2>
							</div>
							<textarea
								name="bio"
								value={formState.bio}
								onChange={handleChange}
								rows={5}
								placeholder="أضف وصفًا قصيرًا عن نفسك أو شركتك"
								className="w-full resize-none rounded-lg border border-(--tertiary-color) bg-(--bg-color) px-3 py-2.5 text-sm text-(--primary-text) outline-none transition focus:border-(--primary-color) focus:ring-2 focus:ring-(--primary-color)/20"
							/>
						</div>

						{/* Company verification */}
						<div className="rounded-2xl border border-border bg-card p-5 sm:p-7 shadow-sm">
							<div className="mb-5 flex items-center justify-between gap-3">
								<div className="flex items-center gap-2.5">
									<span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-(--primary-color)">
										<PiShieldCheck className="h-4 w-4" />
									</span>
									<h2 className="text-base font-semibold text-(--primary-text)">
										توثيق الشركة
										والمستندات
									</h2>
								</div>
								<span
									className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
										companyVerificationStatus ===
											"VERIFIED" ||
										companyVerificationStatus ===
											"APPROVED"
											? "bg-emerald-100 text-emerald-700"
											: companyVerificationStatus ===
												  "REJECTED"
												? "bg-red-100 text-red-700"
												: "bg-amber-100 text-amber-700"
									}`}
								>
									{verificationStatusLabels[
										companyVerificationStatus
									] ??
										companyVerificationStatus}
								</span>
							</div>

							{isVerificationLoading ? (
								<p className="py-8 text-center text-sm text-(--secondary-text)">
									جارٍ تحميل طلب التوثيق...
								</p>
							) : !verificationOrder ? (
								<p className="py-8 text-center text-sm text-(--secondary-text)">
									لا يوجد طلب توثيق حالي
									للشركة.
								</p>
							) : (
								<>
									<div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl bg-(--bg-color) px-4 py-3 text-sm">
										<span className="text-(--secondary-text)">
											حالة الطلب:
										</span>
										<span className="font-medium text-(--primary-text)">
											{verificationStatusLabels[
												verificationOrder
													.status
											] ??
												verificationOrder.status}
										</span>
										{verificationOrder.reviewNotes && (
											<span className="w-full text-xs text-(--secondary-text)">
												ملاحظات
												المراجعة:{" "}
												{
													verificationOrder.reviewNotes
												}
											</span>
										)}
									</div>

									{verificationOrder
										.verificationDocuments
										.length === 0 ? (
										<p className="py-6 text-center text-sm text-(--secondary-text)">
											لا توجد
											مستندات مرفقة
											بهذا الطلب.
										</p>
									) : (
										<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
											{verificationOrder.verificationDocuments.map(
												(
													document,
												) => {
													const label =
														verificationDocumentLabels[
															document
																.documentType
														] ??
														document.documentType;
													return (
														<article
															key={
																document.id
															}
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
																		{verificationStatusLabels[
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
																	aria-label={`فتح ${label} في نافذة جديدة`}
																	className="shrink-0 rounded-md p-1.5 text-(--primary-color) transition hover:bg-(--primary-color)/10"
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
																"REJECTED" &&
																document.rejectionReason && (
																	<p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
																		سبب
																		الرفض:{" "}
																		{
																			document.rejectionReason
																		}
																	</p>
																)}
														</article>
													);
												},
											)}
										</div>
									)}
								</>
							)}
						</div>
					</div>

					{/* Sidebar column: picture uploader first */}
					<div className="w-full lg:w-80 shrink-0">
						<div className="rounded-2xl border border-border bg-card p-5 sm:p-7 shadow-sm lg:sticky lg:top-28">
							<label className="mb-3 block text-sm font-medium text-(--primary-text)">
								الصورة الشخصية
							</label>
							<FileUploadField
								label="رفع صورة جديدة"
								name="picture"
								file={formState.picture}
								onChange={handleFileChange}
								onClear={() =>
									setFormState((prev) => ({
										...prev,
										picture: null,
									}))
								}
								accept="image/*"
							/>
							<div className="mt-4 flex items-center gap-4 rounded-xl border border-(--tertiary-color)/60 bg-(--bg-color) p-3">
								<img
									src={
										picturePreviewUrl ||
										user.picture ||
										"https://via.placeholder.com/120x120?text=Avatar"
									}
									alt={user.username}
									className="h-24 w-24 shrink-0 rounded-2xl object-cover"
								/>
								<div>
									<p className="text-sm font-medium text-(--primary-text)">
										الصورة الحالية
									</p>
									<p className="mt-0.5 text-xs leading-relaxed text-(--secondary-text)">
										ستُستخدم هذه الصورة
										في الملف الشخصي.
									</p>
								</div>
							</div>
						</div>
					</div>
				</form>
			</section>
		</Main>
	);
}
