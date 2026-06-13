import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { DashboardService } from './dashboard.service';

@Controller('dashboard')
@UseGuards(JwtAuthGuard)
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get()
  async getStats(@Req() req: any) {
    const userId = req.user.userId;
    return this.dashboardService.getDashboardStats(userId);
  }

  @Get('search')
  async search(
    @Req() req: any,
    @Query('query') query?: string,
    @Query('type') type?: string,
    @Query('date') dateRange?: string,
  ) {
    const userId = req.user.userId;
    return this.dashboardService.searchFilesAndFolders(userId, query, type, dateRange);
  }
}
