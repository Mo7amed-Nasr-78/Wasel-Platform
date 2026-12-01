import { useQuery } from "@tanstack/react-query";
import { companiesService } from "@/api/services/companies.service";

export function useCurrentVerificationOrder(enabled = true) {
	return useQuery({
		queryKey: ["current-verification-order"],
		queryFn: () => companiesService.getCurrentVerificationOrder(),
		enabled,
		retry: false,
	});
}
