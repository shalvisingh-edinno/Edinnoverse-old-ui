import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class UsersRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findByIdForTenant(id: string, tenantId: string) {
    return this.prisma.user.findFirst({
      where: { id, tenant_id: tenantId },
      select: {
        id: true,
        role: true,
        name: true,
        email: true,
        phone: true,
        avatar_url: true,
        grade: true,
        school_id: true,
        is_active: true,
        preferences: true,
        created_at: true,
      },
    });
  }

  async findAll(tenantId: string, filters: { schoolId?: string; role?: string }) {
    return this.prisma.user.findMany({
      where: {
        tenant_id: tenantId,
        ...(filters.schoolId && { school_id: filters.schoolId }),
        ...(filters.role && { role: filters.role as never }),
        is_active: true,
      },
      select: { id: true, name: true, email: true, role: true, grade: true },
      orderBy: { name: 'asc' },
    });
  }

  async update(id: string, tenantId: string, dto: UpdateUserDto) {
    const exists = await this.prisma.user.findFirst({ where: { id, tenant_id: tenantId } });
    if (!exists) throw new NotFoundException('User not found.');

    return this.prisma.user.update({
      where: { id },
      data: dto,
      select: { id: true, name: true, email: true, avatar_url: true, updated_at: true },
    });
  }

  async deactivate(id: string, tenantId: string) {
    const exists = await this.prisma.user.findFirst({ where: { id, tenant_id: tenantId } });
    if (!exists) throw new NotFoundException('User not found.');

    return this.prisma.user.update({
      where: { id },
      data: { is_active: false },
      select: { id: true },
    });
  }
}
