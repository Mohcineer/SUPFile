import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { FoldersService } from './folders.service';

@Controller('folders')
@UseGuards(JwtAuthGuard)
export class FoldersController {
  constructor(private readonly foldersService: FoldersService) {}

  @Post()
  async create(
    @Req() req: any,
    @Body() body: { name: string; parentId?: string },
  ) {
    const userId = req.user.userId;
    return this.foldersService.createFolder(userId, body.name, body.parentId);
  }

  @Get(':id/contents')
  async getContents(@Req() req: any, @Param('id') id: string) {
    const userId = req.user.userId;
    return this.foldersService.getFolderContents(userId, id);
  }

  @Get(':id/breadcrumbs')
  async getBreadcrumbs(@Req() req: any, @Param('id') id: string) {
    const userId = req.user.userId;
    const actualFolderId = id === 'root' ? null : id;
    return this.foldersService.getBreadcrumbs(userId, actualFolderId);
  }

  @Patch(':id')
  async update(
    @Req() req: any,
    @Param('id') id: string,
    @Body() body: { name?: string; parentId?: string | null },
  ) {
    const userId = req.user.userId;
    if (body.name) {
      return this.foldersService.renameFolder(userId, id, body.name);
    }
    if (body.hasOwnProperty('parentId')) {
      return this.foldersService.moveFolder(userId, id, body.parentId as string | null);
    }
    return { message: 'Aucun changement spécifié' };
  }

  @Delete(':id')
  async delete(@Req() req: any, @Param('id') id: string) {
    const userId = req.user.userId;
    return this.foldersService.softDeleteFolder(userId, id);
  }
}
