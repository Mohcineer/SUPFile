import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import * as fs from 'fs';

@Injectable()
export class FoldersService {
  constructor(private prisma: PrismaService) {}

  async createFolder(userId: string, name: string, parentId?: string) {
    // Si parentId est fourni, vérifier qu'il existe et appartient à l'utilisateur
    if (parentId) {
      const parent = await this.prisma.folder.findFirst({
        where: { id: parentId, userId, isDeleted: false },
      });
      if (!parent) {
        throw new NotFoundException('Dossier parent introuvable');
      }
    }

    return this.prisma.folder.create({
      data: {
        name,
        parentId: parentId || null,
        userId,
      },
    });
  }

  async findById(userId: string, id: string) {
    const folder = await this.prisma.folder.findFirst({
      where: { id, userId },
    });
    if (!folder) {
      throw new NotFoundException('Dossier introuvable');
    }
    return folder;
  }

  async getFolderContents(userId: string, folderId: string | null) {
    // Si folderId est "root", on passe null
    const actualFolderId = folderId === 'root' ? null : folderId;

    let folderDetails: any = null;
    if (actualFolderId) {
      folderDetails = await this.prisma.folder.findFirst({
        where: { id: actualFolderId, userId, isDeleted: false },
      });
      if (!folderDetails) {
        throw new NotFoundException('Dossier introuvable');
      }
    }

    const subfolders = await this.prisma.folder.findMany({
      where: { parentId: actualFolderId, userId, isDeleted: false },
      orderBy: { name: 'asc' },
    });

    const dbFiles = await this.prisma.file.findMany({
      where: { folderId: actualFolderId, userId, isDeleted: false },
      orderBy: { name: 'asc' },
    });

    // Sérialiser les fichiers pour gérer BigInt
    const files = dbFiles.map(f => ({
      ...f,
      size: Number(f.size),
    }));

    return {
      folder: folderDetails,
      subfolders,
      files,
    };
  }

  async renameFolder(userId: string, folderId: string, name: string) {
    const folder = await this.prisma.folder.findFirst({
      where: { id: folderId, userId, isDeleted: false },
    });
    if (!folder) {
      throw new NotFoundException('Dossier introuvable');
    }

    return this.prisma.folder.update({
      where: { id: folderId },
      data: { name },
    });
  }

  async moveFolder(userId: string, folderId: string, targetFolderId: string | null) {
    const folder = await this.prisma.folder.findFirst({
      where: { id: folderId, userId, isDeleted: false },
    });
    if (!folder) {
      throw new NotFoundException('Dossier introuvable');
    }

    // Prévenir le déplacement d'un dossier dans lui-même
    if (targetFolderId === folderId) {
      throw new BadRequestException('Impossible de déplacer un dossier dans lui-même');
    }

    return this.prisma.folder.update({
      where: { id: folderId },
      data: { parentId: targetFolderId },
    });
  }

  async softDeleteFolder(userId: string, folderId: string) {
    const folder = await this.prisma.folder.findFirst({
      where: { id: folderId, userId, isDeleted: false },
    });
    if (!folder) {
      throw new NotFoundException('Dossier introuvable');
    }

    // Effectuer une suppression récursive dans la corbeille
    await this.setFolderDeleteStatusRecursive(folderId, true, new Date());
    return { message: 'Dossier déplacé dans la corbeille avec succès' };
  }

  async restoreFolderRecursive(userId: string, folderId: string) {
    const folder = await this.prisma.folder.findFirst({
      where: { id: folderId, userId, isDeleted: true },
    });
    if (!folder) {
      throw new NotFoundException('Dossier introuvable dans la corbeille');
    }

    // Si le dossier a un parent, et que ce parent est également supprimé,
    // on le détache du parent (on le met à la racine) pour éviter d'avoir
    // un dossier restauré "orphelin" inaccessible.
    if (folder.parentId) {
      const parent = await this.prisma.folder.findUnique({
        where: { id: folder.parentId },
      });
      if (parent && parent.isDeleted) {
        await this.prisma.folder.update({
          where: { id: folderId },
          data: { parentId: null },
        });
      }
    }

    await this.setFolderDeleteStatusRecursive(folderId, false, null);
    return { message: 'Dossier restauré avec succès' };
  }

  private async setFolderDeleteStatusRecursive(folderId: string, isDeleted: boolean, deletedAt: Date | null) {
    // 1. Mettre à jour le statut du dossier lui-même
    await this.prisma.folder.update({
      where: { id: folderId },
      data: { isDeleted, deletedAt },
    });

    // 2. Mettre à jour tous les fichiers de ce dossier
    await this.prisma.file.updateMany({
      where: { folderId },
      data: { isDeleted, deletedAt },
    });

    // 3. Mettre à jour récursivement tous les sous-dossiers
    const subfolders = await this.prisma.folder.findMany({
      where: { parentId: folderId },
      select: { id: true },
    });

    for (const sub of subfolders) {
      await this.setFolderDeleteStatusRecursive(sub.id, isDeleted, deletedAt);
    }
  }

  async getBreadcrumbs(userId: string, folderId: string | null) {
    const trail: any[] = [];
    let currentId = folderId;

    while (currentId) {
      const folder = await this.prisma.folder.findFirst({
        where: { id: currentId, userId },
        select: { id: true, name: true, parentId: true },
      });

      if (!folder) break;
      trail.unshift({ id: folder.id, name: folder.name });
      currentId = folder.parentId;
    }

    return trail;
  }
}
