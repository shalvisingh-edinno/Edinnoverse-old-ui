import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable } from 'rxjs';
import { PrismaService } from '../../prisma/prisma.service';
import type { AuthUser } from '@edinnoverse/types';

@Injectable()
export class TenantInterceptor implements NestInterceptor {
  constructor(private readonly prisma: PrismaService) {}

  async intercept(context: ExecutionContext, next: CallHandler): Promise<Observable<unknown>> {
    const request = context.switchToHttp().getRequest();
    const user = request.user as AuthUser | undefined;

    if (user?.tenantId) {
      await this.prisma.$executeRawUnsafe(
        `SET app.current_tenant = '${user.tenantId}'`,
      );
    }

    return next.handle();
  }
}
