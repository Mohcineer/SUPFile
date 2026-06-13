import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { FoldersService } from '../folders/folders.service';
import { FilesService } from '../files/files.service';
import * as fs from 'fs';

@Injectable()
export class TrashService {
  constructor(
    private prisma: PrismaService,
    private foldersService: FoldersService,
    private filesService: FilesService,
  ) {}

  async listTrash(userId: string) {
    const folders = await this.prisma.folder.findMany({
      where: { userId, isDeleted: true },
      orderBy: { deletedAt: 'desc' },
    });

    const dbFiles = await this.prisma.file.findMany({
      where: { userId, isDeleted: true },
      orderBy: { deletedAt: 'desc' },
    });

    const files = dbFiles.map(f => ({
      ...f,
      size: Number(f.size),
    }));

    return { folders, files };
  }

  async restoreFolder(userId: string, folderId: string) {
    return this.foldersService.restoreFolderRecursive(userId, folderId);
  }

  async restoreFile(userId: string, fileId: string) {
    return this.filesService.restoreFile(userId, fileId);
  }

  async emptyTrash(userId: string) {
    // 1. Récupérer tous les fichiers supprimés pour libérer l'espace disque physique
    const deletedFiles = await this.prisma.file.findMany({
      where: { userId, isDeleted: true },
    });

    for (const file of deletedFiles) {
      if (fs.existsSync(file.path)) {
        try {
          fs.unlinkSync(file.path);
        } catch (err) {
          console.error('Erreur lors de la suppression de:', file.path, err);
        }
      }
    }

    // 2. Récupérer tous les dossiers supprimés et trouver tous leurs fichiers physiques (car un dossier dans la corbeille a pu être supprimé récursivement sans que ses fichiers individuels soient marqués isDeleted=true individuellement)
    const deletedFolders = await this.prisma.folder.findMany({
      where: { userId, isDeleted: true },
    });

    for (const folder of deletedFolders) {
      await this.deletePhysicalFilesOfFolderRecursive(userId, folder.id);
    }

    // 3. Supprimer définitivement de la base de données
    // Grâce aux relations avec onDelete: Cascade, la suppression des fichiers/dossiers se propage.
    
    // Supprimer tous les fichiers marqués supprimés
    const fileDeleteRes = await this.prisma.file.deleteMany({
      where: { userId, isDeleted: true },
    });

    // Supprimer tous les dossiers marqués supprimés
    const folderDeleteRes = await this.prisma.folder.deleteMany({
      where: { userId, isDeleted: true },
    });

    // 4. Recalculer le quota total consommé par l'utilisateur
    const remainingFiles = await this.prisma.file.findMany({
      where: { userId, isDeleted: false },
      select: { size: true },
    });

    const totalUsed = remainingFiles.reduce((acc, f) => acc + BigInt(f.size), 0n);

    await this.prisma.user.update({
      where: { id: userId },
      data: { quotaUsed: totalUsed },
    });

    return { message: 'Corbeille vidée avec succès' };
  }

  private async deletePhysicalFilesOfFolderRecursive(userId: string, folderId: string) {
    // Supprimer physiquement les fichiers de ce dossier
    const files = await this.prisma.file.findMany({
      where: { folderId, userId },
    });

    for (const file of files) {
      if (fs.existsSync(file.path)) {
        try {
          fs.unlinkSync(file.path);
        } catch (err) {
          console.error('Erreur lors de la suppression de:', file.path, err);
        }
      }
    }

    // Parcourir récursivement les sous-dossiers
    const subfolders = await this.prisma.folder.findMany({
      where: { parentId: folderId, userId },
    });

    for (const sub of subfolders) {
      await this.deletePhysicalFilesOfFolderRecursive(userId, sub.id);
    }
  }
}
