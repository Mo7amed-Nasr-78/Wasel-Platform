import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { UserRole } from "@prisma/client";
import { CompanyTypes } from "../decorators/roles.decorator";

type AuthenticatedUser = {
  companyType?: string | null;
  role?: string | null;
};

@Injectable()
export class CompanyTypeGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const companyTypes = this.reflector.getAllAndOverride(CompanyTypes, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!companyTypes?.length) {
      return true;
    }

    const { user } = context
      .switchToHttp()
      .getRequest<{ user?: AuthenticatedUser }>();

    if (user?.role?.trim().toUpperCase() === UserRole.ADMIN) {
      return true;
    }

    return Boolean(
      user &&
        companyTypes.some(
          (companyType) =>
            user.companyType?.toLowerCase() ===
            companyType.trim().toLowerCase(),
        ),
    );
  }
}
