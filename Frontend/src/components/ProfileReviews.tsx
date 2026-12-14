import { PiStar, PiStarFill } from "react-icons/pi";

interface Review {
	id: string;
	companyName: string;
	rating: number;
	date: string;
	reviewText: string;
}

const reviews: Review[] = [
	{
		id: "1",
		companyName: "شركة الأهرام للتصدير",
		rating: 5,
		date: "10 أبريل 2026",
		reviewText: "شركة محترفه وموثوقه، أفضل شركة نقل تعاملنا معها.",
	},
	{
		id: "2",
		companyName: "مصنع القاهرة للمنسوجات",
		rating: 5,
		date: "12 أبريل 2026",
		reviewText: "خدمة ممتازة وأسعار تنافسية، شكراً لفريق العمل.",
	},
	{
		id: "3",
		companyName: "مجموعة النيل الدولية",
		rating: 4,
		date: "14 أبريل 2026",
		reviewText: "تجربة جيدة، شحنات تصل في الوقت المحدد.",
	},
];

function renderStars(rating: number) {
	return (
		<div
			role="img"
			className="flex items-center gap-1"
			aria-label={`${rating} من 5 نجوم`}
		>
			{Array.from({ length: 5 }, (_, index) =>
				index < rating ? (
					<PiStarFill
						key={index}
						aria-hidden="true"
						className="h-4 w-4 text-amber-400"
					/>
				) : (
					<PiStar
						key={index}
						aria-hidden="true"
						className="h-4 w-4 text-(--tertiary-color)"
					/>
				),
			)}
		</div>
	);
}

function ProfileReviews() {
	const totalReviews = reviews.length;
	const averageRating = totalReviews
		? reviews.reduce((sum, review) => sum + review.rating, 0) / totalReviews
		: 0;
	const ratingDistribution = Array.from(
		{ length: 5 },
		(_, index) => 5 - index,
	).map((stars) => {
		const count = reviews.filter((review) => review.rating === stars).length;
		return {
			stars,
			count,
			percentage: totalReviews
				? Math.round((count / totalReviews) * 100)
				: 0,
		};
	});

	return (
		<div className="space-y-6">
			<header>
				<p className="text-sm font-semibold text-(--primary-color)">
					آراء العملاء
				</p>
				<h2 className="mt-1 text-2xl font-bold text-(--primary-text)">
					التقييمات والمراجعات
				</h2>
				<p className="mt-1 text-sm text-(--secondary-text)">
					اطّلع على تجارب وتقييمات شركاء التعامل.
				</p>
			</header>

			<section
				aria-label="ملخص التقييمات"
				className="grid gap-6 rounded-2xl border border-(--tertiary-color)/30 bg-(--secondary-color) p-5 shadow-sm sm:p-6 lg:grid-cols-[minmax(220px,0.8fr)_minmax(0,1.2fr)] lg:gap-8"
			>
				<div className="flex flex-col items-center justify-center rounded-xl bg-(--bg-color)/60 px-5 py-7 text-center">
					<p className="text-sm font-medium text-(--secondary-text)">
						متوسط التقييم
					</p>
					<p className="mt-2 text-5xl font-bold tracking-tight text-(--primary-text)">
						{totalReviews ? averageRating.toFixed(1) : "—"}
					</p>
					<div className="mt-3">
						{renderStars(Math.round(averageRating))}
					</div>
					<p className="mt-3 text-xs text-(--secondary-text)">
						{totalReviews
							? `بناءً على ${totalReviews} تقييمات`
							: "لا توجد تقييمات بعد"}
					</p>
				</div>

				<div className="flex flex-col justify-center">
					<div className="mb-4 flex items-center justify-between gap-3">
						<h3 className="text-base font-bold text-(--primary-text)">
							توزيع التقييمات
						</h3>
						<span className="rounded-full bg-(--primary-color)/8 px-3 py-1 text-xs font-semibold text-(--primary-color)">
							{totalReviews} تقييمات
						</span>
					</div>
					<div className="space-y-3">
						{ratingDistribution.map((item) => (
							<div
								key={item.stars}
								className="grid grid-cols-[2.5rem_minmax(0,1fr)_2rem] items-center gap-3"
							>
								<div className="flex items-center gap-1 text-xs font-medium text-(--secondary-text)">
									<span>{item.stars}</span>
									<PiStarFill
										aria-hidden="true"
										className="h-3.5 w-3.5 text-amber-400"
									/>
								</div>
								<div
									role="progressbar"
									aria-label={`${item.stars} نجوم`}
									aria-valuemin={0}
									aria-valuemax={totalReviews || 1}
									aria-valuenow={item.count}
									className="h-2 overflow-hidden rounded-full bg-(--bg-color)"
								>
									<div
										className="h-full rounded-full bg-amber-400 transition-all duration-300"
										style={{ width: `${item.percentage}%` }}
									/>
								</div>
								<span className="text-left text-xs tabular-nums text-(--secondary-text)">
									{item.count}
								</span>
							</div>
						))}
					</div>
				</div>
			</section>

			<section aria-label="قائمة التقييمات">
				<div className="mb-4 flex items-center justify-between gap-3">
					<div>
						<h3 className="text-lg font-bold text-(--primary-text)">
							آراء العملاء
						</h3>
						<p className="mt-1 text-xs text-(--secondary-text)">
							آراء وملاحظات من شركاء التعامل.
						</p>
					</div>
					<span className="text-sm font-medium text-(--secondary-text)">
						{totalReviews} تقييمات
					</span>
				</div>

				{reviews.length > 0 ? (
					<div className="grid gap-4 lg:grid-cols-2">
						{reviews.map((review) => (
							<article
								key={review.id}
								className="rounded-2xl border border-(--tertiary-color)/30 bg-(--secondary-color) p-5 shadow-sm transition-shadow duration-200 hover:shadow-md sm:p-6"
							>
								<div className="flex items-start justify-between gap-4">
									<div className="flex min-w-0 items-center gap-3">
										<div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-(--primary-color)/10 text-lg font-bold text-(--primary-color)">
											{review.companyName.trim().charAt(0)}
										</div>
										<div className="min-w-0">
											<h4 className="truncate text-sm font-bold text-(--primary-text)">
												{review.companyName}
											</h4>
											<p className="mt-1 text-xs text-(--secondary-text)">
												{review.date}
											</p>
										</div>
									</div>
									<span className="shrink-0 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
										{review.rating}.0 / 5
									</span>
								</div>
								<div className="mt-4">
									{renderStars(review.rating)}
								</div>
								<p className="mt-3 text-sm leading-7 text-(--secondary-text)">
									{review.reviewText}
								</p>
							</article>
						))}
					</div>
				) : (
					<div className="rounded-2xl border border-dashed border-(--tertiary-color)/50 bg-(--secondary-color) px-6 py-14 text-center">
						<span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-(--bg-color) text-(--secondary-text)/60">
							<PiStar className="h-7 w-7" />
						</span>
						<p className="mt-4 text-sm font-semibold text-(--primary-text)">
							لا توجد تقييمات حتى الآن
						</p>
						<p className="mt-1 text-xs text-(--secondary-text)">
							ستظهر تقييمات شركائك هنا بعد إتمام التعاملات.
						</p>
					</div>
				)}
			</section>
		</div>
	);
}

export default ProfileReviews;
