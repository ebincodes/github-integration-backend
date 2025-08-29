import { Controller, Get, Post, Delete, Param, Req, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { SubscriptionService } from './subscription.service';

@ApiTags('subscriptions')
@Controller('subscriptions')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class SubscriptionController {
  constructor(private subscriptionService: SubscriptionService) {}

  @Get()
  @ApiOperation({ summary: 'Get user subscriptions' })
  async getUserSubscriptions(@Req() req) {
    return this.subscriptionService.getUserSubscriptions(req.user.id);
  }

  @Post(':repositoryId')
  @ApiOperation({ summary: 'Subscribe to repository' })
  async subscribe(@Req() req, @Param('repositoryId') repositoryId: string) {
    return this.subscriptionService.subscribe(req.user.id, repositoryId);
  }

  @Delete(':repositoryId')
  @ApiOperation({ summary: 'Unsubscribe from repository' })
  async unsubscribe(@Req() req, @Param('repositoryId') repositoryId: string) {
    await this.subscriptionService.unsubscribe(req.user.id, repositoryId);
    return { message: 'Successfully unsubscribed' };
  }

  @Get('check/:repositoryId')
  @ApiOperation({ summary: 'Check subscription status' })
  async checkSubscription(@Req() req, @Param('repositoryId') repositoryId: string) {
    const isSubscribed = await this.subscriptionService.isSubscribed(req.user.id, repositoryId);
    return { isSubscribed };
  }
}