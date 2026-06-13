import { Module } from '@nestjs/common';
import { TrashController } from './trash.controller';
import { TrashService } from './trash.service';
import { PrismaModule } from '../prisma/prisma.module';
import { FoldersModule } from '../folders/folders.module';
import { FilesModule } from '../files/files.module';

@Module({
  imports: [PrismaModule, FoldersModule, FilesModule],
  controllers: [TrashController],
  providers: [TrashService],
})
export class TrashModule {}
