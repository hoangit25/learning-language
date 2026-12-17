import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { AccessTokenGuard } from '../auth/access-token.guard';
import { CurrentUserId } from '../auth/current-user-id.decorator';

import { UpdateProfileDto } from './dto/update-profile.dto';
import type { PublicUser } from './user.types';
import { UsersService } from './users.service';

@ApiTags('users')
@ApiBearerAuth()
@Controller('users')
@UseGuards(AccessTokenGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  @ApiOperation({ summary: 'Read the authenticated profile' })
  me(@CurrentUserId() userId: string): Promise<PublicUser> {
    return this.usersService.getMe(userId);
  }

  @Patch('me')
  @ApiOperation({ summary: 'Update the authenticated profile' })
  update(@CurrentUserId() userId: string, @Body() dto: UpdateProfileDto): Promise<PublicUser> {
    return this.usersService.updateMe(userId, dto);
  }
}
