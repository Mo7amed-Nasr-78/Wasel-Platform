import { Link } from "react-router-dom";
import { useProps } from "./PropsProvider";
import {
	PiArrowLeft,
	PiArrowsClockwise,
	PiBuilding,
	PiCalendarBlank,
	PiCheckCircle,
	PiPackage,
	PiShieldCheck,
	PiStar,
	PiUser,
} from "react-icons/pi";

function ProfileLook() {
	const { user } = useProps();

	const isManufacturer = user?.role === "MANUFACTURER";
	const isCarrierCompany = user?.role === "CARRIER_COMPANY";
	const companyName =
		user?.company_name || user?.username || "العميل";
	const accountType = isManufacturer
		? "شركة مصنعة"
		: isCarrierCompany
			? "شركة شحن"
			: "مستخدم";
	const isCompanyVerified =
		user?.companyVerificationStatus === "VERIFIED";
	const rating = user?.stats?.rate ?? 0;
	const joinedAt = user?.createdAt
		? new Date(user.createdAt).toLocaleDateString("ar-EG", {
				year: "numeric",
				month: "long",
			})
		: "—";

	const stats = [
		{
			label: "إجمالي الشحنات",
			value: user?.stats?.total_shipments ?? 0,
			icon: PiPackage,
			iconStyle: "bg-blue-50 text-blue-700",
		},
		{
			label: "الشحنات النشطة",
			value: user?.stats?.pending_shipments ?? 0,
			icon: PiArrowsClockwise,
			iconStyle: "bg-emerald-50 text-emerald-700",
		},
		{
			label: "متوسط التقييم",
			value: `${rating.toFixed(1)} / 5`,
			icon: PiStar,
			iconStyle: "bg-amber-50 text-amber-700",
		},
		{
			label: "الشحنات المكتملة",
			value: user?.stats?.completed_shipments ?? 0,
			icon: PiCheckCircle,
			iconStyle: "bg-violet-50 text-violet-700",
		},
	];

	const accountDetails = [
		{
			label: user?.company_name ? "اسم الشركة" : "اسم المستخدم",
			value: companyName,
			icon: PiBuilding,
		},
		{ label: "نوع الحساب", value: accountType, icon: PiUser },
		{ label: "تاريخ الانضمام", value: joinedAt, icon: PiCalendarBlank },
	];

	return (
		<div className="space-y-6">
			<header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
				<div>
					<p className="text-sm font-semibold text-(--primary-color)">
						لوحة الحساب
					</p>
					<h2 className="mt-1 text-2xl font-bold text-(--primary-text)">
						نظرة عامة
					</h2>
					<p className="mt-1 text-sm text-(--secondary-text)">
						ملخص نشاطك ومعلومات حسابك على منصة واصل.
					</p>
				</div>
				<div
					className={`inline-flex w-fit items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold ${
						isCompanyVerified
							? "bg-emerald-50 text-emerald-700"
							: "bg-(--bg-color) text-(--secondary-text)"
					}`}
				>
					<PiShieldCheck className="h-4 w-4" />
					{isCompanyVerified ? "حساب موثق" : "غير موثق"}
				</div>
			</header>

			<section
				aria-label="إحصائيات الحساب"
				className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
			>
				{stats.map((item) => (
					<article
						key={item.label}
						className="group rounded-2xl border border-(--tertiary-color)/35 bg-(--secondary-color) p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md"
					>
						<div className="flex items-start justify-between gap-3">
							<div>
								<p className="text-sm font-medium text-(--secondary-text)">
									{item.label}
								</p>
								<p className="mt-3 text-3xl font-bold tabular-nums text-(--primary-text)">
									{item.value}
								</p>
							</div>
							<div
								className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${item.iconStyle}`}
							>
								<item.icon className="h-5 w-5" />
							</div>
						</div>
					</article>
				))}
			</section>

			<section className="grid gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(260px,0.75fr)]">
				<div className="rounded-2xl border border-(--tertiary-color)/35 bg-(--secondary-color) p-5 shadow-sm sm:p-6">
					<div className="mb-5">
						<h3 className="text-lg font-bold text-(--primary-text)">
							بيانات الحساب
						</h3>
						<p className="mt-1 text-sm text-(--secondary-text)">
							معلومات أساسية عن حسابك.
						</p>
					</div>
					<div className="grid gap-3 sm:grid-cols-2">
						{accountDetails.map((item) => (
							<div
								key={item.label}
								className="flex min-w-0 items-center gap-3 rounded-xl border border-(--tertiary-color)/25 bg-(--bg-color)/60 px-4 py-3.5"
							>
								<div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-(--primary-color)/10 text-(--primary-color)">
									<item.icon className="h-5 w-5" />
								</div>
								<div className="min-w-0">
									<p className="text-xs text-(--secondary-text)">
										{item.label}
									</p>
									<p className="mt-0.5 truncate text-sm font-semibold text-(--primary-text)">
										{item.value}
									</p>
								</div>
							</div>
						))}
					</div>
					<div className="mt-4 rounded-xl bg-(--bg-color)/60 p-4">
						<p className="text-xs font-medium text-(--secondary-text)">
							النبذة التعريفية
						</p>
						<p className="mt-1.5 text-sm leading-6 text-(--primary-text)">
							{user?.bio?.trim() ||
								"أضف نبذة تعريفية لمساعدة الآخرين على معرفة المزيد عنك."}
						</p>
					</div>
				</div>

				<aside className="relative flex flex-col overflow-hidden rounded-2xl bg-linear-to-br from-(--primary-color) to-[#183b8a] p-6 text-white shadow-md sm:p-7">
					<div className="pointer-events-none absolute -left-10 -top-10 h-36 w-36 rounded-full border border-white/10" />
					<div className="pointer-events-none absolute -bottom-16 -right-10 h-48 w-48 rounded-full border border-white/10" />
					<div className="relative flex flex-1 flex-col items-start">
						<span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white/15">
							<PiPackage className="h-5 w-5" />
						</span>
						<h3 className="mt-5 text-xl font-bold">
							فرص جديدة بانتظارك
						</h3>
						<p className="mt-2 text-sm leading-6 text-white/80">
							استكشف الشحنات المتاحة وتواصل مع شركاء النقل
							المناسبين عبر واصل.
						</p>
						<Link
							to="/shipments"
							className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-bold text-(--primary-color) transition hover:bg-white/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-(--primary-color)"
						>
							تصفح الشحنات
							<PiArrowLeft className="h-4 w-4" />
						</Link>
					</div>
				</aside>
			</section>
		</div>
	);
}

export default ProfileLook;
