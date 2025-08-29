import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HttpModule } from '@nestjs/axios';
import { WebhookController } from './webhook.controller';
import { WebhookService } from './webhook.service';
import { GitHubService } from './github.service';
import { Repository } from '../repository/entities/repository.entity';
import { Subscription } from '../subscription/entities/subscription.entity';
import { SubscriptionModule } from '../subscription/subscription.module';
import { NotificationModule } from '../notification/notification.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Repository, Subscription]),
    HttpModule,
    forwardRef(() => SubscriptionModule),
    forwardRef(() => NotificationModule),
  ],
  controllers: [WebhookController],
  providers: [WebhookService, GitHubService],
  exports: [GitHubService],
})
export class WebhookModule {}