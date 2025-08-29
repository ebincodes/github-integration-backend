import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository as TypeOrmRepository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';

import { Repository } from '../repository/entities/repository.entity';
import { SubscriptionService } from '../subscription/subscription.service';
import { NotificationService } from '../notification/notification.service';

@Injectable()
export class WebhookService {
  constructor(
    @InjectRepository(Repository)
    private repositoryRepository: TypeOrmRepository<Repository>,
    private subscriptionService: SubscriptionService,
    private notificationService: NotificationService,
    private configService: ConfigService,
  ) {}

  verifyGitHubWebhook(payload: string, signature: string | undefined): boolean {
    const webhookSecret = this.configService.get('WEBHOOK_SECRET');
    if (!webhookSecret) {
      console.warn('Webhook secret not configured');
      return true; // Allow if no secret is configured (for development)
    }

    // If no signature is provided, reject the webhook
    if (!signature) {
      console.warn('No webhook signature provided');
      return false;
    }

    try {
      const hmac = crypto.createHmac('sha256', webhookSecret);
      const digest = 'sha256=' + hmac.update(payload).digest('hex');
      
      return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(digest));
    } catch (error) {
      console.error('Error verifying webhook signature:', error);
      return false;
    }
  }

  async handlePullRequestEvent(payload: any): Promise<void> {
    const { action, pull_request, repository } = payload;
    // Only handle 'opened' action for new pull requests
    if (action !== 'opened') {
      return;
    }

    try {
      // Find repository in our database
      const repo = await this.repositoryRepository.findOne({
        where: { githubId: repository.id.toString() },
      });

      if (!repo) {
        console.log(`Repository ${repository.full_name} not found in database`);
        return;
      }

      // Get all subscriptions for this repository
      const subscriptions = await this.subscriptionService.getRepositorySubscriptions(repo.id);

      // Send notifications to all subscribers
      for (const subscription of subscriptions) {
        await this.notificationService.sendPullRequestNotification(
          subscription.userId,
          repository.full_name,
          pull_request.title,
          pull_request.html_url,
          pull_request.user.login,
        );
      }

      console.log(`Sent notifications for PR ${pull_request.number} in ${repository.full_name}`);
    } catch (error) {
      console.error('Error processing pull request webhook:', error);
    }
  }
}