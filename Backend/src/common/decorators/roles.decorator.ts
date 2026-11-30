import { Reflector } from "@nestjs/core";

export const Roles = Reflector.createDecorator<string[]>();
export const CompanyTypes = Reflector.createDecorator<string[]>();
export const UserRoles = Reflector.createDecorator<string[]>();