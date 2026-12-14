import { privateHttpClient } from "../client/HttpClient";
import type {
	CreateDriverForm,
	Driver,
} from "@/shared/interfaces/Interfaces";

export type DriversQuery = {
	status?: Driver["status"];
};

class DriversService {
	getDriver(driverId: string) {
		return privateHttpClient.get(`/drivers/${driverId}`);
	}

	getDrivers(query?: DriversQuery) {
		const params = new URLSearchParams();
		if (query?.status) params.set("status", query.status);
		const queryString = params.toString();

		return privateHttpClient.get(
			queryString ? `/drivers?${queryString}` : "/drivers",
		);
	}

	createDriver(formData: CreateDriverForm | FormData) {
		return privateHttpClient.post("/drivers/add", formData, {
			headers: {
				"Content-Type": "multipart/form-data",
			},
		});
	}

	updateDriver(driverId: string, data: FormData | Record<string, unknown>) {
		return privateHttpClient.put(`/drivers/${driverId}`, data, {
			headers: {
				"Content-Type": "multipart/form-data",
			},
		});
	}

	verifyDriver(driverId: string) {
		return privateHttpClient.post(
			`/drivers/${driverId}/verify`,
			undefined,
		);
	}

	commentDriver(driverId: string, comment: string) {
		return privateHttpClient.post(`/drivers/${driverId}/comment`, {
			comment,
		});
	}

	deleteDriver(driverId: string) {
		return privateHttpClient.delete(`/drivers/${driverId}`);
	}

	addVacation(driverId: string, data: Record<string, unknown>) {
		return privateHttpClient.post(`drivers/${driverId}/vacations/add`, data);
	}

	returnFromVacation(vacationId: string) {
		return privateHttpClient.patch(`drivers/vacations/${vacationId}/return`, undefined);
	}

	extendVacation(vacationId: string, data: Record<string, unknown>) {
		return privateHttpClient.patch(`drivers/vacations/${vacationId}/extend`, data);
	}
}

export const drievrsService = new DriversService();
