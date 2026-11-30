import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { UserRoles } from "../decorators/roles.decorator";

type AuthenticatedUser = {
  role?: string | null;
};

@Injectable()
export class UserRoleGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const userRoles = this.reflector.getAllAndOverride(UserRoles, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!userRoles?.length) {
      return true;
    }

    const { user } = context
      .switchToHttp()
      .getRequest<{ user?: AuthenticatedUser }>();

    return Boolean(
      user &&
        userRoles.some(
          (userRole) =>
            user.role?.toLowerCase() === userRole.trim().toLowerCase(),
        ),
    );
  }
}
