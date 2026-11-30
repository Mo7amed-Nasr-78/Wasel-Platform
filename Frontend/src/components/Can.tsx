import { type ReactNode } from "react";
import { useProps } from "./PropsProvider";
import Loader from "./Loader";

type CanProps = {
    children: ReactNode;
    permissions: string[];
    logical?: "and" | "or";
};

function Can({ children, permissions, logical = "and" }: CanProps) {
    const { user, isLoading } = useProps();

    if (isLoading) {
        return <Loader />;
    }

    if (!user) {
        return null;
    }

    const hasPermission = Array.isArray(user.permissions) && permissions.length > 0 && (
        logical === "and"
            ? permissions.every((permission) => user.permissions.includes(permission))
            : permissions.some((permission) => user.permissions.includes(permission))
    );

    return hasPermission ? <>{children}</> : null;
}

export default Can;