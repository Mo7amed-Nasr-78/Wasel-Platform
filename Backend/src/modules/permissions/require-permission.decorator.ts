import { Reflector } from "@nestjs/core";
import { Permission } from "./permissions.constants";

export const RequirePermission = Reflector.createDecorator<Permission>();
