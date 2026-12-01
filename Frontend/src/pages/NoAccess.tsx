import { PiShieldWarning, PiArrowRight } from "react-icons/pi";
import { useNavigate } from "react-router-dom";

export default function NoAccess() {
	const navigate = useNavigate();

	return (
		<div
			dir="rtl"
			className="font-main min-h-screen flex items-center justify-center bg-(--bg-color) px-6"
		>
			<div className="w-full max-w-md text-center">
				<div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-2xl bg-red-500/10 text-red-600">
					<PiShieldWarning className="h-10 w-10" />
				</div>
				<h1 className="text-3xl font-semibold text-(--primary-text)">
					لا تملك صلاحية الوصول
				</h1>
				<p className="mt-3 text-sm leading-relaxed text-(--secondary-text)">
					لا تتوفر لديك الصلاحيات اللازمة لعرض هذه الصفحة.
				</p>
				<button
					type="button"
					onClick={() => navigate("/", { replace: true })}
					className="mt-7 inline-flex h-11 items-center gap-2 rounded-xl bg-(--primary-color) px-5 text-sm font-semibold text-white transition hover:opacity-90"
				>
					<PiArrowRight className="h-4 w-4" />
					العودة إلى الرئيسية
				</button>
			</div>
		</div>
	);
}
