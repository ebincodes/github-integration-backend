import { Controller, Get, Param, Req, UseGuards, Post } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RepositoryService } from './repository.service';

@ApiTags('repositories')
@Controller('repositories')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class RepositoryController {
  constructor(private repositoryService: RepositoryService) {}

  @Get()
  @ApiOperation({ summary: 'Get user repositories' })
  async getUserRepositories(@Req() req) {
    return this.repositoryService.getUserRepositories(req.user.id);
  }

  @Post('sync')
  @ApiOperation({ summary: 'Sync repositories from GitHub' })
  async syncRepositories(@Req() req) {
    return this.repositoryService.syncUserRepositories(req.user.id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get repository by ID' })
  async getRepository(@Param('id') id: string) {
    return this.repositoryService.findById(id);
  }
}