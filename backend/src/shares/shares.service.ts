import { Injectable, NotFoundException, BadRequestException, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcrypt';

@Injectable()
export class SharesService {
  constructor(private prisma: PrismaService) {}

  // --- Partage Public (ShareLink) ---
  async createPublicShare(
    userId: string,
    data: {
      fileId?: string;
      folderId?: string;
      password?: string;
      expiresAt?: string;
    },
  ) {
    if (!data.fileId && !data.folderId) {
      throw new BadRequestException('Vous devez spécifier un fichier ou un dossier à partager.');
    }

    // Vérifier les permissions d'origine
    if (data.fileId) {
      const file = await this.prisma.file.findFirst({
        where: { id: data.fileId, userId, isDeleted: false },
      });
      if (!file) throw new NotFoundException('Fichier introuvable');
    }

    if (data.folderId) {
      const folder = await this.prisma.folder.findFirst({
        where: { id: data.folderId, userId, isDeleted: false },
      });
      if (!folder) throw new NotFoundException('Dossier introuvable');
    }

    const hashedPassword = data.password ? await bcrypt.hash(data.password, 10) : null;
    const expirationDate = data.expiresAt ? new Date(data.expiresAt) : null;

    const share = await this.prisma.shareLink.create({
      data: {
        fileId: data.fileId || null,
        folderId: data.folderId || null,
        password: hashedPassword,
        expiresAt: expirationDate,
      },
      include: {
        file: true,
        folder: true,
      },
    });

    return this.serializeShareLink(share);
  }

  /** Évite les erreurs JSON.stringify sur les champs BigInt (ex: file.size). */
  private serializeShareLink(share: {
    id: string;
    fileId: string | null;
    folderId: string | null;
    expiresAt: Date | null;
    createdAt: Date;
    password: string | null;
    file?: { id: string; name: string; size: bigint; mimeType: string } | null;
    folder?: { id: string; name: string } | null;
  }) {
    return {
      id: share.id,
      fileId: share.fileId,
      folderId: share.folderId,
      expiresAt: share.expiresAt,
      createdAt: share.createdAt,
      hasPassword: !!share.password,
      type: share.fileId ? 'file' : 'folder',
      item:
        share.fileId && share.file
          ? {
              id: share.file.id,
              name: share.file.name,
              size: Number(share.file.size),
              mimeType: share.file.mimeType,
            }
          : share.folderId && share.folder
            ? { id: share.folder.id, name: share.folder.name }
            : null,
    };
  }

  async getPublicShareMetadata(shareId: string) {
    const share = await this.prisma.shareLink.findUnique({
      where: { id: shareId },
      include: {
        file: true,
        folder: true,
      },
    });

    if (!share) {
      throw new NotFoundException('Lien de partage introuvable');
    }

    // Vérifier l'expiration
    if (share.expiresAt && new Date() > share.expiresAt) {
      throw new ForbiddenException('Le lien de partage a expiré.');
    }

    // Ne jamais renvoyer le mot de passe en clair !
    return {
      id: share.id,
      hasPassword: !!share.password,
      expiresAt: share.expiresAt,
      createdAt: share.createdAt,
      type: share.fileId ? 'file' : 'folder',
      item: (share.fileId && share.file)
        ? {
            id: share.file.id,
            name: share.file.name,
            size: Number(share.file.size),
            mimeType: share.file.mimeType,
          }
        : (share.folderId && share.folder)
        ? {
            id: share.folder.id,
            name: share.folder.name,
          }
        : null,
    };
  }

  async verifyPassword(shareId: string, password?: string) {
    const share = await this.prisma.shareLink.findUnique({
      where: { id: shareId },
    });

    if (!share) {
      throw new NotFoundException('Lien de partage introuvable');
    }

    if (share.expiresAt && new Date() > share.expiresAt) {
      throw new ForbiddenException('Le lien de partage a expiré.');
    }

    if (!share.password) {
      return { success: true };
    }

    if (!password) {
      throw new UnauthorizedException('Mot de passe requis pour accéder à ce partage.');
    }

    const isValid = await bcrypt.compare(password, share.password);
    if (!isValid) {
      throw new UnauthorizedException('Mot de passe incorrect.');
    }

    return { success: true };
  }

  async deletePublicShare(userId: string, shareId: string) {
    const share = await this.prisma.shareLink.findUnique({
      where: { id: shareId },
      include: {
        file: true,
        folder: true,
      },
    });

    if (!share) {
      throw new NotFoundException('Lien de partage introuvable');
    }

    // Vérifier la propriété de l'élément d'origine
    const itemUserId = (share.fileId && share.file) ? share.file.userId : (share.folder ? share.folder.userId : '');
    if (!itemUserId || itemUserId !== userId) {
      throw new ForbiddenException('Accès refusé');
    }

    await this.prisma.shareLink.delete({
      where: { id: shareId },
    });

    return { message: 'Lien de partage supprimé avec succès' };
  }

  // --- Partage Interne (FolderShare) ---
  async shareFolderInternally(
    userId: string,
    folderId: string,
    targetUserEmail: string,
  ) {
    // 1. Vérifier que le dossier appartient bien à l'utilisateur
    const folder = await this.prisma.folder.findFirst({
      where: { id: folderId, userId, isDeleted: false },
    });

    if (!folder) {
      throw new NotFoundException('Dossier introuvable');
    }

    // 2. Trouver l'utilisateur cible par email
    const targetUser = await this.prisma.user.findUnique({
      where: { email: targetUserEmail },
    });

    if (!targetUser) {
      throw new NotFoundException('Aucun utilisateur inscrit avec cet e-mail.');
    }

    if (targetUser.id === userId) {
      throw new BadRequestException('Vous ne pouvez pas partager un dossier avec vous-même.');
    }

    // 3. Créer le partage
    try {
      return await this.prisma.folderShare.create({
        data: {
          folderId,
          sharedWithUserId: targetUser.id,
        },
        include: {
          folder: true,
          sharedWithUser: {
            select: {
              email: true,
            },
          },
        },
      });
    } catch (err) {
      throw new BadRequestException('Ce dossier est déjà partagé avec cet utilisateur.');
    }
  }

  async listFoldersSharedWithMe(userId: string) {
    const shares = await this.prisma.folderShare.findMany({
      where: { sharedWithUserId: userId, folder: { isDeleted: false } },
      include: {
        folder: {
          include: {
            user: {
              select: {
                email: true,
              },
            },
          },
        },
      },
    });

    return shares.map(s => ({
      shareId: s.id,
      folderId: s.folder.id,
      name: s.folder.name,
      ownerEmail: s.folder.user.email,
      createdAt: s.createdAt,
    }));
  }

  private async assertSharedFolderAccess(userId: string, folderId: string) {
    let currentId: string | null = folderId;

    while (currentId) {
      const share = await this.prisma.folderShare.findFirst({
        where: {
          folderId: currentId,
          sharedWithUserId: userId,
          folder: { isDeleted: false },
        },
        include: { folder: { include: { user: { select: { email: true } } } } },
      });

      if (share) {
        return { ownerId: share.folder.userId, rootShare: share };
      }

      const parent = await this.prisma.folder.findUnique({
        where: { id: currentId },
        select: { parentId: true },
      });
      currentId = parent?.parentId ?? null;
    }

    throw new ForbiddenException('Accès refusé à ce dossier partagé');
  }

  async getSharedFolderContents(userId: string, folderId: string) {
    const { ownerId, rootShare } = await this.assertSharedFolderAccess(userId, folderId);
    const actualFolderId = folderId;

    const folderDetails = await this.prisma.folder.findFirst({
      where: { id: actualFolderId, isDeleted: false },
    });

    const subfolders = await this.prisma.folder.findMany({
      where: { parentId: actualFolderId, userId: ownerId, isDeleted: false },
      orderBy: { name: 'asc' },
    });

    const dbFiles = await this.prisma.file.findMany({
      where: { folderId: actualFolderId, userId: ownerId, isDeleted: false },
      orderBy: { name: 'asc' },
    });

    return {
      folder: folderDetails,
      subfolders,
      files: dbFiles.map((f) => ({ ...f, size: Number(f.size) })),
      isShared: true,
      ownerEmail: rootShare.folder.user.email,
    };
  }

  async getSharedFolderBreadcrumbs(userId: string, folderId: string) {
    const { ownerId } = await this.assertSharedFolderAccess(userId, folderId);
    const trail: { id: string; name: string }[] = [];
    let currentId: string | null = folderId;

    while (currentId) {
      const folder = await this.prisma.folder.findFirst({
        where: { id: currentId, userId: ownerId },
        select: { id: true, name: true, parentId: true },
      });
      if (!folder) break;
      trail.unshift({ id: folder.id, name: folder.name });
      currentId = folder.parentId;
    }

    return trail;
  }

  async listMySharedLinks(userId: string) {
    const links = await this.prisma.shareLink.findMany({
      where: {
        OR: [
          { file: { userId } },
          { folder: { userId } },
        ],
      },
      include: {
        file: true,
        folder: true,
      },
    });

    return links.map(l => ({
      id: l.id,
      type: l.fileId ? 'file' : 'folder',
      name: (l.fileId && l.file) ? l.file.name : (l.folder ? l.folder.name : ''),
      itemId: l.fileId ? l.fileId : l.folderId,
      expiresAt: l.expiresAt,
      hasPassword: !!l.password,
    }));
  }
}
