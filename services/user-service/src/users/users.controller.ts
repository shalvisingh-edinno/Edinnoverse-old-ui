import { Controller, Get, Patch, Delete, Param, Body, Query, UseGuards } from '@nestjs/common';
import { UsersService } from './users.service';
import { UpdateUserDto } from './dto/update-user.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthUser } from '@edinnoverse/types';

@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  @Roles('student', 'teacher', 'school_admin', 'super_admin', 'parent')
  getMyProfile(@CurrentUser() user: AuthUser) {
    return this.usersService.getProfile(user.userId, user);
  }

  @Patch('me')
  @Roles('student', 'teacher', 'school_admin', 'parent')
  updateMyProfile(@CurrentUser() user: AuthUser, @Body() dto: UpdateUserDto) {
    return this.usersService.updateProfile(user.userId, dto, user);
  }

  @Get()
  @Roles('teacher', 'school_admin', 'super_admin')
  listUsers(
    @CurrentUser() user: AuthUser,
    @Query('school_id') schoolId?: string,
    @Query('role') role?: string,
  ) {
    return this.usersService.listUsers(user, { schoolId, role });
  }

  @Get(':id')
  @Roles('teacher', 'school_admin', 'super_admin')
  getUser(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.usersService.getProfile(id, user);
  }

  @Patch(':id')
  @Roles('school_admin', 'super_admin')
  updateUser(@Param('id') id: string, @Body() dto: UpdateUserDto, @CurrentUser() user: AuthUser) {
    return this.usersService.updateProfile(id, dto, user);
  }

  @Delete(':id')
  @Roles('school_admin', 'super_admin')
  deactivateUser(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.usersService.deactivateUser(id, user);
  }
}
