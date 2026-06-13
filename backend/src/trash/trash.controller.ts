import { Controller, Delete, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { TrashService } from './trash.service';

@Controller('trash')
@UseGuards(JwtAuthGuard)
export class TrashController {
  constructor(private readonly trashService: TrashService) {}

  @Get()
  async getTrash(@Req() req: any) {
    const userId = req.user.userId;
    return this.trashService.listTrash(userId);
  }

  @Post('restore/folder/:id')
  async restoreFolder(@Req() req: any, @Param('id') id: string) {
    const userId = req.user.userId;
    return this.trashService.restoreFolder(userId, id);
  }

  @Post('restore/file/:id')
  async restoreFile(@Req() req: any, @Param('id') id: string) {
    const userId = req.user.userId;
    return this.trashService.restoreFile(userId, id);
  }

  @Delete('empty')
  async empty(@Req() req: any) {
    const userId = req.user.userId;
    return this.trashService.emptyTrash(userId);
  }
}
