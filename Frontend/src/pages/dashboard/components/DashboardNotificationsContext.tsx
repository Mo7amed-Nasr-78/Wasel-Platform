import {
	createContext,
	useContext,
	useEffect,
	useState,
	type ReactNode,
} from "react";

export type DashboardNotification = {
	id: number;
	title: string;
	message: string;
	time: string;
	status: "success" | "info" | "warning";
	read: boolean;
};

const demoNotificationsSeed: DashboardNotification[] = [
	{
		id: 1,
		title: "تحديث حالة الشحنة",
		message: "تم نقل شحنتك إلى مرحلة التوصيل في الطريق",
		time: "منذ 3 دقائق",
		status: "info",
		read: false,
	},
	{
		id: 2,
		title: "عرض جديد",
		message: "استلمت عرضًا جديدًا من شركة النقل المتحدة",
		time: "منذ 12 دقيقة",
		status: "success",
		read: false,
	},
	{
		id: 3,
		title: "تذكير",
		message: "يرجى مراجعة المستندات المرفقة قبل تاريخ التسليم",
		time: "منذ ساعة",
		status: "warning",
		read: true,
	},
];

type DashboardNotificationsContextValue = {
	notifications: DashboardNotification[];
	unreadCount: number;
	markAllAsRead: () => void;
	removeNotification: (id: number) => void;
};

const DashboardNotificationsContext = createContext<
	DashboardNotificationsContextValue | undefined
>(undefined);

export function DashboardNotificationsProvider({
	children,
}: {
	children: ReactNode;
}) {
	const [notifications, setNotifications] = useState<DashboardNotification[]>(
		demoNotificationsSeed,
	);

	useEffect(() => {
		const intervalId = setInterval(() => {
			setNotifications((previous) => [
				{
					id: Date.now(),
					title: "إشعار فوري",
					message: "تم تحديث حالة الشحنة بشكل مباشر من النظام",
					time: "الآن",
					status: "info",
					read: false,
				},
				...previous,
			].slice(0, 8));
		}, 18000);

		return () => clearInterval(intervalId);
	}, []);

	const value = {
		notifications,
		unreadCount: notifications.filter((item) => !item.read).length,
		markAllAsRead: () =>
			setNotifications((previous) =>
				previous.map((item) => ({ ...item, read: true })),
			),
		removeNotification: (id: number) =>
			setNotifications((previous) =>
				previous.filter((item) => item.id !== id),
			),
	};

	return (
		<DashboardNotificationsContext.Provider value={value}>
			{children}
		</DashboardNotificationsContext.Provider>
	);
}

export function useDashboardNotifications() {
	const context = useContext(DashboardNotificationsContext);
	if (!context) {
		throw new Error(
			"useDashboardNotifications must be used within DashboardNotificationsProvider",
		);
	}
	return context;
}
