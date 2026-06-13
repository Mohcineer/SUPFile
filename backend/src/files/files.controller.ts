import {
  Controller,
  Post,
  UploadedFile,
  UseInterceptors,
  Req,
  UseGuards,
  Body,
  Get,
  Param,
  Res,
  Patch,
  Delete,
  HttpStatus,
  HttpCode,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { FilesService } from './files.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import * as fs from 'fs';

@Controller()
export class FilesController {
  constructor(private readonly filesService: FilesService) {}

  @Post('files/upload')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: process.env.STORAGE_PATH || './storage',
        filename: (req, file, cb) => {
          const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
          cb(null, unique + extname(file.originalname));
        },
      }),
    }),
  )
  async upload(
    @Req() req: any,
    @UploadedFile() file: any,
    @Body('folderId') folderId?: string,
  ) {
    if (!file) {
      return { message: 'No file received' };
    }

    const userId = req.user.userId;

    return this.filesService.createFile({
      name: file.originalname,
      path: file.path,
      size: file.size,
      mimeType: file.mimetype,
      userId,
      folderId: folderId || undefined,
    });
  }

  @Get('files/:id')
  @UseGuards(JwtAuthGuard)
  async getMetadata(@Req() req: any, @Param('id') id: string) {
    const userId = req.user.userId;
    return this.filesService.findById(userId, id);
  }

  @Get('files/:id/download')
  @UseGuards(JwtAuthGuard)
  async download(
    @Req() req: any,
    @Param('id') id: string,
    @Res() res: any,
  ) {
    const userId = req.user.userId;
    let file;
    try {
      file = await this.filesService.assertFileAccess(userId, id);
    } catch {
      return res.status(404).json({ message: 'Fichier introuvable' });
    }
    if (!file || file.isDeleted) {
      return res.status(404).json({ message: 'Fichier introuvable' });
    }

    if (!fs.existsSync(file.path)) {
      return res.status(404).json({ message: 'Fichier physique introuvable sur le serveur' });
    }

    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(file.name)}"`);
    
    return res.sendFile(fs.realpathSync(file.path));
  }

  @Get('files/:id/stream')
  @UseGuards(JwtAuthGuard)
  async streamMedia(@Req() req: any, @Param('id') id: string, @Res() res: any) {
    const userId = req.user.userId;
    let file;
    try {
      file = await this.filesService.assertFileAccess(userId, id);
    } catch {
      return res.status(404).json({ message: 'Fichier introuvable' });
    }
    if (!file || file.isDeleted) {
      return res.status(404).json({ message: 'Fichier introuvable' });
    }

    if (!fs.existsSync(file.path)) {
      return res.status(404).json({ message: 'Fichier physique introuvable' });
    }

    res.setHeader('Content-Type', file.mimeType);
    return res.sendFile(fs.realpathSync(file.path));
  }

  @Patch('files/:id')
  @UseGuards(JwtAuthGuard)
  async updateFile(
    @Req() req: any,
    @Param('id') id: string,
    @Body() body: { name?: string; folderId?: string | null },
  ) {
    const userId = req.user.userId;
    if (body.name) {
      return this.filesService.renameFile(userId, id, body.name);
    }
    if (body.hasOwnProperty('folderId')) {
      return this.filesService.moveFile(userId, id, body.folderId as string | null);
    }
    return { message: 'Aucune modification spécifiée' };
  }

  @Delete('files/:id')
  @UseGuards(JwtAuthGuard)
  async deleteFile(@Req() req: any, @Param('id') id: string) {
    const userId = req.user.userId;
    return this.filesService.softDeleteFile(userId, id);
  }

  // Route de téléchargement de dossier ZIP
  @Get('folders/:id/zip')
  @UseGuards(JwtAuthGuard)
  async downloadFolderZip(
    @Req() req: any,
    @Param('id') id: string,
    @Res() res: any,
  ) {
    const userId = req.user.userId;
    return this.filesService.getZipStreamOfFolder(userId, id, res);
  }
}