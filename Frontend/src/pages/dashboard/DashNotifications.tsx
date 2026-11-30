import { PiCheckCircle, PiClockCountdown, PiInfo } from "react-icons/pi";
import DashHeader from "./components/DashHeader";
import { useNotifications } from "@/api/hooks/notifications/useNotifications";

import { useMarkAllNotificationsAsRead } from "@/api/hooks/notifications/useMarkAllNotificationsAsRead";
import { useMarkNotificationAsRead } from "@/api/hooks/notifications/useMarkNotificationAsRead";

function DashNotifications() {
	const { notifications, unreadCount } = useNotifications();
	const { mutate: markAllAsRead } = useMarkAllNotificationsAsRead();
	const { mutate: markNotificationAsRead } = useMarkNotificationAsRead();

	return (
		<div className="flex h-full w-full flex-col">
			<DashHeader title="الإشعارات" />

			<div className="mb-4 flex items-center justify-between">
				<p className="font-main text-sm text-(--secondary-text)">
					{unreadCount} غير مقروءة
				</p>
				<button
					type="button"
					onClick={() => markAllAsRead()}
					className="font-main text-sm text-(--primary-color) hover:opacity-80"
				>
					تحديد الكل كمقروء
				</button>
			</div>

			<div className="min-h-0 flex-1 overflow-y-auto rounded-2xl border border-(--tertiary-color)/20 bg-(--secondary-color) p-4">
				<div className="flex flex-col gap-3">
					{notifications.length === 0 ? (
						<div className="rounded-2xl border border-dashed border-(--tertiary-color)/50 p-8 text-center font-main text-sm text-(--secondary-text)">
							لا توجد إشعارات جديدة
						</div>
					) : (
						notifications.map((item) => {
							const Icon =
									item.type === "OFFER_ACCEPTED"
									? PiCheckCircle
									: PiInfo;

							return (
								<div
									key={item.id}
									role="button"
									tabIndex={0}
									onClick={() =>
										markNotificationAsRead(item.id)
									}
									onKeyDown={(event) => {
										if (
											event.key === "Enter" ||
											event.key === " "
										) {
											event.preventDefault();
											markNotificationAsRead(item.id);
										}
									}}
									className={`cursor-pointer rounded-2xl border p-4 ${
										item.read
											? "border-(--tertiary-color)/20 bg-(--bg-color)"
											: "border-(--primary-color)/30 bg-(--primary-color)/5"
									}`}
								>
									<div className="flex items-start justify-between gap-3">
										<div className="flex items-start gap-3">
											<div className="mt-1 text-2xl text-(--primary-color)">
												<Icon />
											</div>
											<div>
												<h2 className="font-main text-base text-(--primary-text)">
													{
														item.title
													}
												</h2>
												<p className="mt-1 font-main text-sm text-(--secondary-text)">
													{
														item.message
													}
												</p>
											</div>
										</div>
									</div>
									<div className="mt-3 flex items-center justify-between">
										<span className="flex items-center gap-1 font-main text-xs text-(--secondary-text)">
											<PiClockCountdown className="text-sm" />
											{new Intl.RelativeTimeFormat("ar", {
												numeric: "auto",
											}).format(
												Math.round(
													(new Date(item.createdAt).getTime() -
														Date.now()) /
														60000,
												),
												"minute",
											)}
										</span>
										{!item.read && (
											<span className="font-main text-xs text-(--primary-color)">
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
		</div>
	);
}

export default DashNotifications;
