import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { CompanyType, UserRole } from "@prisma/client";
import { RequirePermission } from "./require-permission.decorator";
import { Permission, permissionsFor } from "./permissions.constants";

type AuthenticatedUser = {
  role?: UserRole | null;
  companyType?: CompanyType | null;
};

@Injectable()
export class RequirePermissionGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredPermission = this.reflector.getAllAndOverride<Permission>(
      RequirePermission,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredPermission) {
      return true;
    }

    const { user } = context
      .switchToHttp()
      .getRequest<{ user?: AuthenticatedUser }>();

    if (!user?.role) {
      return false;
    }

    const rolePermissions = permissionsFor(
      user.role,
      user.companyType ?? undefined,
    );

    return rolePermissions.includes(requiredPermission);
  }
}
