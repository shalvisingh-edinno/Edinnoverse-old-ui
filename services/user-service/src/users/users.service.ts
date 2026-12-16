import { Injectable, NotFoundException } from '@nestjs/common';
import { UsersRepository } from './users.repository';
import type { UpdateUserDto } from './dto/update-user.dto';
import type { AuthUser } from '@edinnoverse/types';

@Injectable()
export class UsersService {
  constructor(private readonly usersRepository: UsersRepository) {}

  async getProfile(userId: string, caller: AuthUser) {
    const user = await this.usersRepository.findByIdForTenant(userId, caller.tenantId);
    if (!user) throw new NotFoundException('User not found.');
    return { data: user, meta: {} };
  }

  async updateProfile(userId: string, dto: UpdateUserDto, caller: AuthUser) {
    const updated = await this.usersRepository.update(userId, caller.tenantId, dto);
    return { data: updated, meta: {} };
  }

  async listUsers(caller: AuthUser, filters: { schoolId?: string; role?: string }) {
    const users = await this.usersRepository.findAll(caller.tenantId, filters);
    return { data: users, meta: { total: users.length } };
  }

  async deactivateUser(userId: string, caller: AuthUser) {
    await this.usersRepository.deactivate(userId, caller.tenantId);
    return { data: { id: userId }, meta: {} };
  }
}
