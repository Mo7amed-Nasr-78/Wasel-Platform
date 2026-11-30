import { useMutation, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import toast from "react-hot-toast";
import { useProps } from "@/components/PropsProvider";
import { notificationsService } from "@/api/services/notifications.service";
import type { DashboardNotification } from "./useNotifications";

export function useMarkAllNotificationsAsRead() {
	const queryClient = useQueryClient();
	const { user } = useProps();
	const notificationsQueryKey = ["notifications", user?.userId];

	return useMutation({
		mutationFn: () => notificationsService.markAllAsRead(),
		onMutate: async () => {
			await queryClient.cancelQueries({
				queryKey: notificationsQueryKey,
			});
			const previousNotifications =
				queryClient.getQueryData<DashboardNotification[]>(
					notificationsQueryKey,
				);

			queryClient.setQueryData<DashboardNotification[]>(
				notificationsQueryKey,
				(previous = []) =>
					previous.map((notification) => ({
						...notification,
						read: true,
					})),
			);

			return { previousNotifications };
		},
		onError: (error, _variables, context) => {
			if (context?.previousNotifications) {
				queryClient.setQueryData(
					notificationsQueryKey,
					context.previousNotifications,
				);
			}

			const message = isAxiosError(error)
				? error.response?.data?.message
				: undefined;
			toast.error(
				typeof message === "string"
					? message
					: "تعذر تحديد الإشعارات كمقروءة",
			);
		},
	});
}
