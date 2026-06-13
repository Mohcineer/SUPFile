import {
  Body,
  Controller,
  Put,
  Req,
  UseGuards,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { UsersService } from './users.service';
import * as bcrypt from 'bcrypt';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Put('me')
  async updateMe(
    @Req() req: any,
    @Body() body: { email?: string; avatar?: string },
  ) {
    const userId = req.user.userId;
    return this.usersService.updateUser(userId, body);
  }

  @Put('password')
  async changePassword(
    @Req() req: any,
    @Body() body: { oldPassword?: string; newPassword?: string },
  ) {
    const userId = req.user.userId;
    const user = await this.usersService.findByEmail(req.user.email);
    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    if (body.oldPassword && body.newPassword) {
      const valid = await bcrypt.compare(body.oldPassword, user.password);
      if (!valid) {
        throw new UnauthorizedException('Ancien mot de passe incorrect');
      }

      const hash = await bcrypt.hash(body.newPassword, 10);
      return this.usersService.updatePassword(userId, hash);
    } else {
      throw new UnauthorizedException('Champs de mots de passe requis');
    }
  }
}
