import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { AuthGuard } from "@/common/guards/jwtAuth.guard";
import { PermissionsController } from "./permissions.controller";
import { RequirePermissionGuard } from "./require-permission.guard";

@Module({
  imports: [JwtModule],
  controllers: [PermissionsController],
  providers: [AuthGuard, RequirePermissionGuard],
  exports: [AuthGuard, RequirePermissionGuard],
})
export class PermissionsModule {}
