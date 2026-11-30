import { useState } from "react";
import {
	PiBell,
	PiCheckCircle,
	PiClockCountdown,
	PiCrown,
	PiInfo,
	PiX,
} from "react-icons/pi";
import { useProps } from "@/components/PropsProvider";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { useNotifications } from "@/api/hooks/notifications/useNotifications";
import { useMarkAllNotificationsAsRead } from "@/api/hooks/notifications/useMarkAllNotificationsAsRead";
import { useMarkNotificationAsRead } from "@/api/hooks/notifications/useMarkNotificationAsRead";

const notificationPresentation = {
	OFFER_ACCEPTED: {
		label: "تم قبول العرض",
		color: "text-emerald-600",
		icon: PiCheckCircle,
	},
	OFFER_REJECTED: {
		label: "تم رفض العرض",
		color: "text-red-500",
		icon: PiX,
	},
	SHIPMENT_UPDATED: {
		label: "تحديث الشحنة",
		color: "text-blue-600",
		icon: PiClockCountdown,
	},
	GENERAL: {
		label: "إشعار عام",
		color: "text-(--primary-color)",
		icon: PiInfo,
	},
} as const;

function formatNotificationTime(createdAt: string) {
	const date = new Date(createdAt);
	if (Number.isNaN(date.getTime())) return "الآن";

	return new Intl.RelativeTimeFormat("ar", { numeric: "auto" }).format(
		Math.round((date.getTime() - Date.now()) / 60000),
		"minute",
	);
}

function DashHeader({ title }: { title: string }) {
	const { user } = useProps();
	const { t } = useTranslation();
	const navigate = useNavigate();
	const [isDropdownOpen, setIsDropdownOpen] = useState(false);
	const { notifications, unreadCount } = useNotifications();
	const { mutate: markAllAsRead } = useMarkAllNotificationsAsRead();
	const { mutate: markNotificationAsRead } = useMarkNotificationAsRead();

	if (!user) return null;

	return (
		<>
			<header className="relative">
				<div className="flex items-center justify-between mb-4">
					<h1 className="font-main text-3xl text-(--primary-text) capitalize">
						{t(title)}
					</h1>
					<div className="flex items-center gap-2">
						<div className="relative">
							<button
								type="button"
								onClick={() => {
									setIsDropdownOpen(
										(prev) => !prev,
									);
								}}
								className="w-11 h-11 flex items-center justify-center border border-(--primary-color) rounded-full text-xl text-(--primary-color) duration-300 hover:text-(--secondary-color) hover:bg-(--primary-color) cursor-pointer relative"
							>
								<PiBell />
								{unreadCount > 0 && (
									<span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 flex items-center justify-center rounded-full bg-red-500 text-[10px] text-white font-bold z-100">
										{unreadCount}
									</span>
								)}
							</button>
						</div>
						<div className="flex items-center gap-2 rounded-full border border-(--primary-color)/40 bg-(--secondary-color) py-1 pe-3 ps-1 shadow-sm">
							<div className="w-9 h-9 overflow-hidden rounded-full border border-(--primary-color) shrink-0">
								<img
									src={user.picture}
									alt="picture"
									className="w-full h-full object-cover"
								/>
							</div>
							<div className="leading-tight text-start">
								<p className="font-main text-sm font-medium text-(--primary-text)">
									{user.company_name ? user.company_name : user.first_name + " " + user.last_name } 
								</p>
								<div className="flex items-center gap-1.5"> 
									<p className="font-main text-[11px] text-(--secondary-text)">
										{user.role}
									</p>
								</div>
							</div>
						</div>
					</div>
				</div>
			</header>

			{isDropdownOpen && (
				<div className="absolute left-4 top-17 z-50 w-[min(390px,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-(--tertiary-color)/30 bg-(--secondary-color) shadow-2xl">
					<div className="flex items-center justify-between border-b border-(--tertiary-color)/30 px-4 py-3">
						<div>
							<h2 className="font-main text-lg text-(--primary-text)">
								الإشعارات
							</h2>
							<p className="font-main text-xs text-(--secondary-text)">
								{unreadCount} غير مقروءة
							</p>
						</div>
						<button
							type="button"
							onClick={() => markAllAsRead()}
							disabled={unreadCount === 0}
							className="font-main text-xs text-(--primary-color) hover:opacity-80"
						>
							تحديد الكل كمقروء
						</button>
					</div>

					<div className="max-h-[min(420px,calc(100vh-180px))] overflow-y-auto p-3">
						<div className="flex flex-col gap-3">
							{notifications.length === 0 ? (
								<div className="rounded-2xl border border-dashed border-(--tertiary-color)/50 p-5 text-center font-main text-sm text-(--secondary-text)">
									لا توجد إشعارات جديدة
								</div>
							) : (
								notifications
									.slice(0, 3)
									.map((item) => {
										const presentation =
											notificationPresentation[
												item.type as keyof typeof notificationPresentation
											] ??
											notificationPresentation.GENERAL;
										const Icon =
											presentation.icon;

										return (
											<div
												key={
													item.id
												}
												role={
													"button"
												}
												tabIndex={0}
												onClick={() => {
													markNotificationAsRead(
														item.id,
													);
													if (
														item.shipmentId
													) {
														navigate(
															`/shipments/${item.shipmentId}`,
														);
													}
												}}
												onKeyDown={(
													event,
												) => {
													if (
														event.key === "Enter" ||
														event.key === " "
													) {
														event.preventDefault();
														markNotificationAsRead(
															item.id,
														);
														if (item.shipmentId) {
															navigate(
																`/shipments/${item.shipmentId}`,
															);
														}
													}
												}}
												className={`rounded-2xl border p-3 transition-colors ${
													item.read
														? "border-(--tertiary-color)/20 bg-(--bg-color)"
														: "border-(--primary-color)/30 bg-(--primary-color)/5"
												} cursor-pointer ${item.shipmentId ? "hover:border-(--primary-color)/60" : ""}`}
											>
												<div className="flex items-start justify-between gap-3">
													<div className="flex items-start gap-2">
														<div
															className={`mt-1 text-xl ${presentation.color}`}
														>
															<Icon />
														</div>
														<div>
															<div className="flex items-center gap-2">
																<h3 className="font-main text-base text-(--primary-text)">
																	{
																		item.title
																	}
																</h3>
																<span
																	className={`rounded-full bg-current/10 px-2 py-0.5 font-main text-[10px] ${presentation.color}`}
																>
																	{
																		presentation.label
																	}
																</span>
															</div>
															<p className="font-main text-sm text-(--secondary-text) mt-1">
																{
																	item.message
																}
															</p>
														</div>
													</div>
												</div>
												<div className="mt-2 flex items-center justify-between">
													<span className="flex items-center gap-1 font-main text-xs text-(--secondary-text)">
														<PiClockCountdown className="text-sm" />
														{formatNotificationTime(
															item.createdAt,
														)}
													</span>
													{!item.read && (
														<span className="font-main text-[10px] text-(--primary-color)">
															جديد
														</span>
													)}
												</div>
											</div>
										);
									})
							)}
						</div>
					</div>
					<button
						type="button"
						onClick={() => {
							setIsDropdownOpen(false);
							navigate("/dashboard/notifications");
						}}
						className="w-full border-t border-(--tertiary-color)/30 px-4 py-3 text-center font-main text-sm text-(--primary-color) hover:bg-(--primary-color)/5"
					>
						عرض كل الإشعارات
					</button>
				</div>
			)}
		</>
	);
}

export default DashHeader;
