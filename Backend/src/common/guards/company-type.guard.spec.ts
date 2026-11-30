import { ExecutionContext } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { CompanyTypeGuard } from "./company-type.guard";

describe("CompanyTypeGuard", () => {
  let guard: CompanyTypeGuard;
  let reflector: Reflector;

  const createContext = (user?: { role?: string; companyType?: string }) =>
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
      .mockReturnValue(["TRANSPORTATION"]);
    guard = new CompanyTypeGuard(reflector);
  });

  it("allows platform admins regardless of company type", () => {
    expect(
      guard.canActivate(
        createContext({ role: "ADMIN", companyType: "MANUFACTURER" }),
      ),
    ).toBe(true);
  });

  it("continues to enforce the configured company type for other roles", () => {
    expect(
      guard.canActivate(
        createContext({ role: "COMPANY_OWNER", companyType: "MANUFACTURER" }),
      ),
    ).toBe(false);
  });
});
