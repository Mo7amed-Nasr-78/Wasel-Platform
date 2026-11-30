import { privateHttpClient } from "../client/HttpClient";

class NotificationsService {
	getNotifications() {
		return privateHttpClient.get("/notifications");
	}

	markAllAsRead() {
		return privateHttpClient.patch("/notifications/read-all", {});
	}

	markAsRead(notificationId: string | number) {
		return privateHttpClient.patch(
			`/notifications/${notificationId}/read`,
			{},
		);
	}
}

export const notificationsService = new NotificationsService();
