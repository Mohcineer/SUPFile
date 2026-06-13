import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from '../users/users.service';
import * as fs from 'fs';
import * as path from 'path';
import archiver from 'archiver';

const QUOTA_LIMIT = 32212254720n; // 30 Go en octets

@Injectable()
export class FilesService {
  constructor(
    private prisma: PrismaService,
    private usersService: UsersService,
  ) {}

  async findFileDirect(id: string) {
    return this.prisma.file.findUnique({
      where: { id },
    });
  }

  async createFile(data: {
    name: string;
    path: string;
    size: number;
    mimeType: string;
    userId: string;
    folderId?: string;
  }) {
    // 1. Récupérer l'utilisateur pour vérifier son quota restant
    const user = await this.prisma.user.findUnique({
      where: { id: data.userId },
      select: { quotaUsed: true },
    });

    if (!user) {
      // Supprimer le fichier physiquement si l'utilisateur n'existe pas
      if (fs.existsSync(data.path)) {
        fs.unlinkSync(data.path);
      }
      throw new NotFoundException('Utilisateur introuvable');
    }

    const fileSize = BigInt(data.size);
    const currentQuota = BigInt(user.quotaUsed);

    if (currentQuota + fileSize > QUOTA_LIMIT) {
      // Supprimer le fichier physiquement si le quota est dépassé
      if (fs.existsSync(data.path)) {
        fs.unlinkSync(data.path);
      }
      throw new BadRequestException('Quota de stockage dépassé (limite de 30 Go).');
    }

    // 2. Si folderId est fourni, vérifier sa validité
    if (data.folderId) {
      const folder = await this.prisma.folder.findFirst({
        where: { id: data.folderId, userId: data.userId, isDeleted: false },
      });
      if (!folder) {
        if (fs.existsSync(data.path)) {
          fs.unlinkSync(data.path);
        }
        throw new NotFoundException('Dossier parent introuvable');
      }
    }

    // 3. Créer la métadonnée du fichier
    const file = await this.prisma.file.create({
      data: {
        name: data.name,
        path: data.path,
        size: fileSize,
        mimeType: data.mimeType,
        userId: data.userId,
        folderId: data.folderId || null,
      },
    });

    // 4. Mettre à jour le quota de l'utilisateur
    await this.usersService.updateQuotaUsed(data.userId, data.size);

    return {
      ...file,
      size: Number(file.size),
    };
  }

  async findById(userId: string, id: string) {
    const file = await this.assertFileAccess(userId, id);
    return {
      ...file,
      size: Number(file.size),
    };
  }

  /** Propriétaire ou accès via un dossier partagé (y compris sous-dossiers). */
  async assertFileAccess(userId: string, fileId: string) {
    const file = await this.prisma.file.findFirst({
      where: { id: fileId, isDeleted: false },
    });
    if (!file) {
      throw new NotFoundException('Fichier introuvable');
    }
    if (file.userId === userId) {
      return file;
    }

    let folderId: string | null = file.folderId;
    while (folderId) {
      const share = await this.prisma.folderShare.findFirst({
        where: {
          folderId,
          sharedWithUserId: userId,
          folder: { isDeleted: false },
        },
      });
      if (share) {
        return file;
      }
      const parent = await this.prisma.folder.findUnique({
        where: { id: folderId },
        select: { parentId: true },
      });
      folderId = parent?.parentId ?? null;
    }

    throw new NotFoundException('Fichier introuvable');
  }

  async renameFile(userId: string, fileId: string, name: string) {
    const file = await this.prisma.file.findFirst({
      where: { id: fileId, userId, isDeleted: false },
    });
    if (!file) {
      throw new NotFoundException('Fichier introuvable');
    }

    const updated = await this.prisma.file.update({
      where: { id: fileId },
      data: { name },
    });

    return {
      ...updated,
      size: Number(updated.size),
    };
  }

  async moveFile(userId: string, fileId: string, targetFolderId: string | null) {
    const file = await this.prisma.file.findFirst({
      where: { id: fileId, userId, isDeleted: false },
    });
    if (!file) {
      throw new NotFoundException('Fichier introuvable');
    }

    if (targetFolderId) {
      const folder = await this.prisma.folder.findFirst({
        where: { id: targetFolderId, userId, isDeleted: false },
      });
      if (!folder) {
        throw new NotFoundException('Dossier cible introuvable');
      }
    }

    const updated = await this.prisma.file.update({
      where: { id: fileId },
      data: { folderId: targetFolderId },
    });

    return {
      ...updated,
      size: Number(updated.size),
    };
  }

  async softDeleteFile(userId: string, fileId: string) {
    const file = await this.prisma.file.findFirst({
      where: { id: fileId, userId, isDeleted: false },
    });
    if (!file) {
      throw new NotFoundException('Fichier introuvable');
    }

    await this.prisma.file.update({
      where: { id: fileId },
      data: { isDeleted: true, deletedAt: new Date() },
    });

    // Optionnel: on conserve le quotaUsed tant que le fichier est dans la corbeille
    // car dropbox/drive soustraient généralement après suppression définitive.

    return { message: 'Fichier déplacé dans la corbeille avec succès' };
  }

  async restoreFile(userId: string, fileId: string) {
    const file = await this.prisma.file.findFirst({
      where: { id: fileId, userId, isDeleted: true },
    });
    if (!file) {
      throw new NotFoundException('Fichier introuvable dans la corbeille');
    }

    // Si le fichier était dans un dossier qui est également supprimé,
    // on le détache du dossier pour le placer à la racine lors de la restauration.
    let folderId = file.folderId;
    if (folderId) {
      const parentFolder = await this.prisma.folder.findUnique({
        where: { id: folderId },
      });
      if (parentFolder && parentFolder.isDeleted) {
        folderId = null;
      }
    }

    await this.prisma.file.update({
      where: { id: fileId },
      data: { isDeleted: false, deletedAt: null, folderId },
    });

    return { message: 'Fichier restauré avec succès' };
  }

  async deleteFilePermanently(userId: string, fileId: string) {
    const file = await this.prisma.file.findFirst({
      where: { id: fileId, userId },
    });
    if (!file) {
      throw new NotFoundException('Fichier introuvable');
    }

    // Supprimer le fichier physiquement du disque
    if (fs.existsSync(file.path)) {
      try {
        fs.unlinkSync(file.path);
      } catch (err) {
        console.error('Erreur lors de la suppression physique du fichier:', err);
      }
    }

    // Libérer le quota de l'utilisateur
    await this.usersService.updateQuotaUsed(userId, -Number(file.size));

    // Supprimer l'enregistrement en BDD
    await this.prisma.file.delete({
      where: { id: fileId },
    });

    return { message: 'Fichier supprimé définitivement' };
  }

  // --- Gestion de la génération de l'archive ZIP ---
  async getZipStreamOfFolder(userId: string, folderId: string, res: any) {
    const folder = await this.prisma.folder.findFirst({
      where: { id: folderId, userId, isDeleted: false },
    });
    if (!folder) {
      throw new NotFoundException('Dossier introuvable');
    }

    const archive = archiver('zip', {
      zlib: { level: 9 }, // compression max
    });

    res.attachment(`${folder.name}.zip`);

    archive.on('error', (err) => {
      throw new BadRequestException(err.message);
    });

    archive.pipe(res);

    await this.addFolderToZipRecursive(userId, folderId, archive, '');

    await archive.finalize();
  }

  private async addFolderToZipRecursive(userId: string, folderId: string, archive: archiver.Archiver, relativePathTrail: string) {
    // 1. Ajouter tous les fichiers de ce dossier
    const files = await this.prisma.file.findMany({
      where: { folderId, userId, isDeleted: false },
    });

    for (const file of files) {
      if (fs.existsSync(file.path)) {
        const fileZipPath = relativePathTrail ? path.join(relativePathTrail, file.name) : file.name;
        archive.file(file.path, { name: fileZipPath });
      }
    }

    // 2. Récupérer et traiter récursivement les sous-dossiers
    const subfolders = await this.prisma.folder.findMany({
      where: { parentId: folderId, userId, isDeleted: false },
    });

    for (const sub of subfolders) {
      const subZipPath = relativePathTrail ? path.join(relativePathTrail, sub.name) : sub.name;
      await this.addFolderToZipRecursive(userId, sub.id, archive, subZipPath);
    }
  }
}
