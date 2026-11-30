import { useQuery } from "@tanstack/react-query";
import {
	companiesService,
	type VerificationOrdersQuery,
} from "@/api/services/companies.service";

export function useVerificationOrders(query?: VerificationOrdersQuery) {
	return useQuery({
		queryKey: ["verification-orders", query],
		queryFn: () => companiesService.getVerificationOrders(query),
		retry: false,
	});
}
