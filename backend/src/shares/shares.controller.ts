import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Req,
  Res,
  UseGuards,
  Query,
  HttpStatus,
  HttpCode,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { SharesService } from './shares.service';
import { FilesService } from '../files/files.service';
import { PrismaService } from '../prisma/prisma.service';
import * as fs from 'fs';

@Controller('shares')
export class SharesController {
  constructor(
    private readonly sharesService: SharesService,
    private readonly filesService: FilesService,
    private readonly prisma: PrismaService,
  ) {}

  // --- API Sécurisées (JWT) ---

  @Post('public')
  @UseGuards(JwtAuthGuard)
  async createPublic(
    @Req() req: any,
    @Body()
    body: {
      fileId?: string;
      folderId?: string;
      password?: string;
      expiresAt?: string;
    },
  ) {
    const userId = req.user.userId;
    return this.sharesService.createPublicShare(userId, body);
  }

  @Get('my-links')
  @UseGuards(JwtAuthGuard)
  async listMyLinks(@Req() req: any) {
    const userId = req.user.userId;
    return this.sharesService.listMySharedLinks(userId);
  }

  @Delete('public/:id')
  @UseGuards(JwtAuthGuard)
  async deletePublic(@Req() req: any, @Param('id') id: string) {
    const userId = req.user.userId;
    return this.sharesService.deletePublicShare(userId, id);
  }

  @Post('internal')
  @UseGuards(JwtAuthGuard)
  async shareInternal(
    @Req() req: any,
    @Body() body: { folderId: string; email: string },
  ) {
    const userId = req.user.userId;
    return this.sharesService.shareFolderInternally(userId, body.folderId, body.email);
  }

  @Get('internal')
  @UseGuards(JwtAuthGuard)
  async listInternalShared(@Req() req: any) {
    const userId = req.user.userId;
    return this.sharesService.listFoldersSharedWithMe(userId);
  }

  @Get('internal/:folderId/contents')
  @UseGuards(JwtAuthGuard)
  async getSharedContents(@Req() req: any, @Param('folderId') folderId: string) {
    const userId = req.user.userId;
    return this.sharesService.getSharedFolderContents(userId, folderId);
  }

  @Get('internal/:folderId/breadcrumbs')
  @UseGuards(JwtAuthGuard)
  async getSharedBreadcrumbs(@Req() req: any, @Param('folderId') folderId: string) {
    const userId = req.user.userId;
    return this.sharesService.getSharedFolderBreadcrumbs(userId, folderId);
  }

  // --- API Publiques (Non-Sécurisées / Accès Libre) ---

  @Get('public/:id/metadata')
  async getMetadata(@Param('id') id: string) {
    return this.sharesService.getPublicShareMetadata(id);
  }

  @Post('public/:id/verify')
  @HttpCode(HttpStatus.OK)
  async verifyPassword(
    @Param('id') id: string,
    @Body() body: { password?: string },
  ) {
    return this.sharesService.verifyPassword(id, body.password);
  }

  @Get('public/:id/download')
  async downloadPublic(
    @Param('id') id: string,
    @Query('password') password?: string,
    @Res() res?: any,
  ) {
    // 1. Valider le mot de passe et l'expiration
    await this.sharesService.verifyPassword(id, password);

    // 2. Récupérer le lien
    const share = await this.prisma.shareLink.findUnique({
      where: { id },
      include: { file: true, folder: true },
    });

    if (!share) {
      return res.status(404).json({ message: 'Partage introuvable.' });
    }

    if (share.fileId && share.file) {
      const file = share.file;
      if (file.isDeleted) {
        return res.status(404).json({ message: 'Le fichier partagé a été supprimé.' });
      }

      if (!fs.existsSync(file.path)) {
        return res.status(404).json({ message: 'Fichier physique introuvable sur le serveur.' });
      }

      res.setHeader('Content-Type', file.mimeType);
      res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(file.name)}"`);
      return res.sendFile(fs.realpathSync(file.path));
    } else if (share.folderId && share.folder) {
      const folder = share.folder;
      if (folder.isDeleted) {
        return res.status(404).json({ message: 'Le dossier partagé a été supprimé.' });
      }

      return this.filesService.getZipStreamOfFolder(folder.userId, folder.id, res);
    } else {
      return res.status(400).json({ message: 'Type de partage invalide.' });
    }
  }
}
