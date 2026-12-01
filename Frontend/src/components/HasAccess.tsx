import { useEffect, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import Loader from "./Loader";
import { useProps } from "./PropsProvider";
import NoAccess from "@/pages/NoAccess";

type HasAccessProps = {
	children: ReactNode;
	permissions?: string[];
	logical?: "and" | "or";
};

export default function HasAccess({
	children,
	permissions = [],
	logical = "and",
}: HasAccessProps) {
	const { user, isLoading, isAuthInitialized } = useProps();
	const navigate = useNavigate();

	useEffect(() => {
		if (isAuthInitialized && !user) {
			navigate("/", { replace: true });
		}
	}, [isAuthInitialized, user, navigate]);

	if (!isAuthInitialized || isLoading) {
		return <Loader />;
	}

	if (!user) {
		return null;
	}

	if (permissions.length === 0) {
		return <>{children}</>;
	}

	const hasAccess =
		logical === "and"
			? permissions.every((permission) =>
					user.permissions.includes(permission),
				)
			: permissions.some((permission) =>
					user.permissions.includes(permission),
				);

	return hasAccess ? <>{children}</> : <NoAccess />;
}
