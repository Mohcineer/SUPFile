import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

const QUOTA_LIMIT = 32212254720n; // 30 Go en octets

@Injectable()
export class DashboardService {
  constructor(private prisma: PrismaService) {}

  async getDashboardStats(userId: string) {
    // 1. Récupérer le quota utilisé
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { quotaUsed: true },
    });

    const used = user ? Number(user.quotaUsed) : 0;

    // 2. Récupérer tous les fichiers actifs
    const files = await this.prisma.file.findMany({
      where: { userId, isDeleted: false },
      select: { size: true, mimeType: true },
    });

    // 3. Calculer la répartition par catégorie
    let video = 0;
    let audio = 0;
    let image = 0;
    let document = 0;
    let other = 0;

    for (const file of files) {
      const size = Number(file.size);
      const mime = file.mimeType.toLowerCase();

      if (mime.startsWith('video/')) {
        video += size;
      } else if (mime.startsWith('audio/')) {
        audio += size;
      } else if (mime.startsWith('image/')) {
        image += size;
      } else if (
        mime.startsWith('text/') ||
        mime === 'application/pdf' ||
        mime.includes('word') ||
        mime.includes('excel') ||
        mime.includes('powerpoint') ||
        mime.includes('office')
      ) {
        document += size;
      } else {
        other += size;
      }
    }

    // 4. Récupérer les 5 derniers fichiers
    const dbRecents = await this.prisma.file.findMany({
      where: { userId, isDeleted: false },
      orderBy: { createdAt: 'desc' },
      take: 5,
    });

    const recentFiles = dbRecents.map(f => ({
      ...f,
      size: Number(f.size),
    }));

    return {
      quota: {
        used,
        limit: Number(QUOTA_LIMIT),
        percent: Number(((BigInt(used) * 100n) / QUOTA_LIMIT)),
      },
      breakdown: {
        video,
        audio,
        image,
        document,
        other,
      },
      recentFiles,
    };
  }

  // --- Recherche unifiée avec filtres ---
  async searchFilesAndFolders(
    userId: string,
    query?: string,
    type?: string,
    dateRange?: string,
  ) {
    const searchFilter: any = {
      userId,
      isDeleted: false,
    };

    if (query) {
      searchFilter.name = {
        contains: query,
        mode: 'insensitive',
      };
    }

    // Filtre de date
    if (dateRange) {
      const now = new Date();
      let startDate = new Date();

      if (dateRange === 'week') {
        startDate.setDate(now.getDate() - 7);
      } else if (dateRange === 'month') {
        startDate.setMonth(now.getMonth() - 1);
      } else if (dateRange === 'year') {
        startDate.setFullYear(now.getFullYear() - 1);
      }

      searchFilter.createdAt = {
        gte: startDate,
      };
    }

    // 1. Rechercher les dossiers (les filtres de type MIME ne s'appliquent qu'aux fichiers)
    let folders: any[] = [];
    if (!type) {
      folders = await this.prisma.folder.findMany({
        where: {
          userId,
          isDeleted: false,
          name: query ? { contains: query, mode: 'insensitive' } : undefined,
          createdAt: searchFilter.createdAt,
        },
        orderBy: { name: 'asc' },
      });
    }

    // Filtre de type de fichier
    if (type) {
      if (type === 'image') {
        searchFilter.mimeType = { startsWith: 'image/' };
      } else if (type === 'video') {
        searchFilter.mimeType = { startsWith: 'video/' };
      } else if (type === 'audio') {
        searchFilter.mimeType = { startsWith: 'audio/' };
      } else if (type === 'document') {
        searchFilter.OR = [
          { mimeType: { startsWith: 'text/' } },
          { mimeType: 'application/pdf' },
          { mimeType: { contains: 'office' } },
          { mimeType: { contains: 'word' } },
          { mimeType: { contains: 'excel' } },
        ];
      }
    }

    const dbFiles = await this.prisma.file.findMany({
      where: searchFilter,
      orderBy: { name: 'asc' },
    });

    const files = dbFiles.map(f => ({
      ...f,
      size: Number(f.size),
    }));

    return {
      folders,
      files,
    };
  }
}
