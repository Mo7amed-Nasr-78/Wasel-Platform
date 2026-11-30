import { ExecutionContext } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { CompanyType, UserRole } from "@prisma/client";
import { Permission } from "./permissions.constants";
import { RequirePermissionGuard } from "./require-permission.guard";

describe("RequirePermissionGuard", () => {
  let guard: RequirePermissionGuard;
  let reflector: Reflector;

  const createContext = (user?: {
    role?: UserRole | string;
    companyType?: CompanyType | string;
  }) =>
    ({
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: () => ({
        getRequest: () => ({ user }),
      }),
    }) as unknown as ExecutionContext;

  beforeEach(() => {
    reflector = new Reflector();
    jest
      .spyOn(reflector, "getAllAndOverride")
      .mockReturnValue(Permission.VIEW_SHIPMENT_OFFERS);
    guard = new RequirePermissionGuard(reflector);
  });

  it("allows roles with the required permission", () => {
    expect(
      guard.canActivate(
        createContext({
          role: UserRole.COMPANY_OWNER,
          companyType: CompanyType.MANUFACTURER,
        }),
      ),
    ).toBe(true);
  });

  it("denies company owners without a supported company type", () => {
    expect(guard.canActivate(createContext({ role: UserRole.COMPANY_OWNER })))
      .toBe(false);
  });

  it("denies roles without the required permission", () => {
    expect(guard.canActivate(createContext({ role: "UNKNOWN" }))).toBe(false);
  });

  it("allows admins with the required permission", () => {
    expect(guard.canActivate(createContext({ role: UserRole.ADMIN }))).toBe(
      true,
    );
  });
});
