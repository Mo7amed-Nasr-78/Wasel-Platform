import { Controller, Get, Request, UseGuards } from "@nestjs/common";
import { CompanyType, UserRole } from "@prisma/client";
import { AuthGuard } from "@/common/guards/jwtAuth.guard";
import { Permission, permissionsFor } from "./permissions.constants";

type AuthenticatedPermissionsRequest = {
  user: {
    role: UserRole;
    companyType?: CompanyType | null;
  };
};

@Controller("permissions")
export class PermissionsController {
  @Get("me")
  @UseGuards(AuthGuard)
  getCurrentUserPermissions(
    @Request() req: AuthenticatedPermissionsRequest,
  ): Permission[] {
    return permissionsFor(req.user.role, req.user.companyType ?? undefined);
  }

  @Get()
  getAllPermissions(): Permission[] {
    return Object.values(Permission);
  }
}
