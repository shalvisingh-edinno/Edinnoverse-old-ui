import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { UsersService } from '../src/users/users.service';
import { UsersRepository } from '../src/users/users.repository';
import type { AuthUser } from '@edinnoverse/types';

const mockRepository = {
  findByIdForTenant: jest.fn(),
  findAll: jest.fn(),
  update: jest.fn(),
  deactivate: jest.fn(),
};

const mockCaller: AuthUser = {
  userId: 'user-1',
  tenantId: 'tenant-1',
  role: 'school_admin',
  email: 'admin@test.com',
};

describe('UsersService', () => {
  let service: UsersService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: UsersRepository, useValue: mockRepository },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
    jest.clearAllMocks();
  });

  describe('getProfile', () => {
    it('returns user data when found in tenant', async () => {
      const mockUser = { id: 'user-1', name: 'Test User', email: 'test@test.com' };
      mockRepository.findByIdForTenant.mockResolvedValue(mockUser);

      const result = await service.getProfile('user-1', mockCaller);

      expect(result.data).toEqual(mockUser);
      expect(mockRepository.findByIdForTenant).toHaveBeenCalledWith('user-1', 'tenant-1');
    });

    it('throws NotFoundException when user not found', async () => {
      mockRepository.findByIdForTenant.mockResolvedValue(null);

      await expect(service.getProfile('nonexistent', mockCaller)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('deactivateUser', () => {
    it('calls repository deactivate with correct tenant scope', async () => {
      mockRepository.deactivate.mockResolvedValue({ id: 'user-1' });

      await service.deactivateUser('user-1', mockCaller);

      expect(mockRepository.deactivate).toHaveBeenCalledWith('user-1', 'tenant-1');
    });
  });
});
