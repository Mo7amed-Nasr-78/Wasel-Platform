import { useEffect, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { notificationsService } from "@/api/services/notifications.service";
import { socket } from "@/socket/socket";
import { useProps } from "@/components/PropsProvider";

export type DashboardNotification = {
	id: string | number;
	title: string;
	message: string;
	type: string;
	shipmentId?: string | null;
	read: boolean;
	createdAt: string;
};

type NotificationPayload = {
	id?: string | number;
	_id?: string | number;
	title?: string;
	message?: string;
	type?: string | null;
	shipmentId?: string;
	read?: boolean;
	createdAt?: string;
	isRead?: boolean;
};

const realtimeNotificationListeners = new Set<
	(notification: DashboardNotification) => void
>();

function dispatchRealtimeNotification(notification: NotificationPayload) {
	const normalized = normalizeNotification(notification);
	realtimeNotificationListeners.forEach((listener) => listener(normalized));
}

function subscribeToRealtimeNotifications(
	listener: (notification: DashboardNotification) => void,
) {
	realtimeNotificationListeners.add(listener);
	if (realtimeNotificationListeners.size === 1) {
		socket.on("newNotification", dispatchRealtimeNotification);
	}

	return () => {
		realtimeNotificationListeners.delete(listener);
		if (realtimeNotificationListeners.size === 0) {
			socket.off("newNotification", dispatchRealtimeNotification);
		}
	};
}

function getMessageDetails(message: unknown): Partial<NotificationPayload> {
	if (typeof message !== "string") {
		return message && typeof message === "object"
			? (message as Partial<NotificationPayload>)
			: {};
	}

	try {
		const parsed: unknown = JSON.parse(message);
		return parsed && typeof parsed === "object"
			? (parsed as Partial<NotificationPayload>)
			: { message };
	} catch {
		return { message };
	}
}

function normalizeNotification(
	notification: NotificationPayload,
): DashboardNotification {
	const details = getMessageDetails(notification.message);

	return {
		id: notification.id ?? notification._id ?? Date.now(),
		title: notification.title ?? details.title ?? "إشعار جديد",
		message:
			typeof details.message === "string"
				? details.message
				: typeof notification.message === "string"
					? notification.message
					: "لديك إشعار جديد",
		type: notification.type ?? details.type ?? "GENERAL",
		shipmentId:
			notification.shipmentId ?? details.shipmentId ?? null,
		read: notification.isRead ?? notification.read ?? details.read ?? false,
		createdAt: notification.createdAt ?? new Date().toISOString(),
	};
}

function mergeNotifications(
	loaded: DashboardNotification[],
	current: DashboardNotification[] = [],
) {
	const byId = new Map<string | number, DashboardNotification>();
	current.forEach((notification) => byId.set(notification.id, notification));
	loaded.forEach((notification) => byId.set(notification.id, notification));

	return [...byId.values()].sort(
		(a, b) =>
			new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
	).slice(0, 50);
}

export function useNotifications() {
	const queryClient = useQueryClient();
	const { user } = useProps();
	const notificationsQueryKey = useMemo(
		() => ["notifications", user?.userId],
		[user?.userId],
	);
	const { data: notifications = [], error } = useQuery({
		queryKey: notificationsQueryKey,
		enabled: Boolean(user?.userId),
		queryFn: async () => {
			const response = await notificationsService.getNotifications();
			if (!Array.isArray(response.data)) {
				throw new Error("Invalid notifications response");
			}
			return response.data.map((notification: NotificationPayload) =>
				normalizeNotification(notification),
			);
		},
		onSuccess: (loadedNotifications) => {
			queryClient.setQueryData<DashboardNotification[]>(
				notificationsQueryKey,
				(current) => mergeNotifications(loadedNotifications, current),
			);
		},
	});
	useEffect(
		() =>
			subscribeToRealtimeNotifications((notification) => {
				queryClient.setQueryData<DashboardNotification[]>(
					notificationsQueryKey,
					(current = []) =>
						mergeNotifications([notification], current),
				);
			}),
		[notificationsQueryKey, queryClient],
	);

	return {
		notifications,
		error,
		unreadCount: notifications.filter(
			(notification) => !notification.read,
		).length,
	};
}
