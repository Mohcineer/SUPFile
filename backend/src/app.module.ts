import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { FilesModule } from './files/files.module';
import { UsersModule } from './users/users.module';
import { FoldersModule } from './folders/folders.module';
import { TrashModule } from './trash/trash.module';
import { SharesModule } from './shares/shares.module';
import { DashboardModule } from './dashboard/dashboard.module';

@Module({
  imports: [
    AuthModule,
    FilesModule,
    UsersModule,
    FoldersModule,
    TrashModule,
    SharesModule,
    DashboardModule,
  ],
})
export class AppModule {}