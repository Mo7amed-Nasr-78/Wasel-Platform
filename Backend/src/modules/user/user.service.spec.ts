import { Test, TestingModule } from '@nestjs/testing';
import { UserService } from './user.service';
import { PrismaService } from '@/database/prisma/prisma.service';
import { R2Service } from '@/shared/services/r2/r2.service';
import { CompanyType, UserRole, VerificationStatus } from '@prisma/client';
import { Permission } from '../permissions/permissions.constants';

describe('UserService', () => {
  let service: UserService;
  const prisma = {
    profile: {
      findUnique: jest.fn(),
    },
    shipment: {
      count: jest.fn().mockResolvedValue(0),
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserService,
        { provide: PrismaService, useValue: prisma },
        { provide: R2Service, useValue: {} },
      ],
    }).compile();

    service = module.get<UserService>(UserService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('includes permissions for the current user role and company type', async () => {
    prisma.profile.findUnique.mockResolvedValue({
      id: 'profile-id',
      username: 'maker',
      role: UserRole.COMPANY_OWNER,
      userId: 'user-id',
      user: {
        company: {
          companyName: 'Maker Co',
          companyType: CompanyType.MANUFACTURER,
          companyVerificationStatus: VerificationStatus.VERIFIED,
        },
      },
    });

    const user = await service.getUser('maker', true);

    expect(user.permissions).toContain(Permission.CREATE_SHIPMENTS);
    expect(user.permissions).not.toContain(Permission.CREATE_OFFERS);
  });
});
