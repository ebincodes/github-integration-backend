import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Notification, NotificationType, NotificationStatus } from './entities/notification.entity';
import { User } from '../user/entities/user.entity';
import { EmailService } from './email.service';

export interface CreateNotificationDto {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  metadata?: any;
}

@Injectable()
export class NotificationService {
  constructor(
    @InjectRepository(Notification)
    private notificationRepository: Repository<Notification>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private emailService: EmailService,
  ) {}

  async createNotification(createNotificationDto: CreateNotificationDto): Promise<Notification> {
    const notification = this.notificationRepository.create(createNotificationDto);
    return this.notificationRepository.save(notification);
  }

  async sendPullRequestNotification(
    userId: string,
    repositoryName: string,
    pullRequestTitle: string,
    pullRequestUrl: string,
    pullRequestAuthor: string,
  ): Promise<void> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
    });

    if (!user || !user.email) {
      console.log(`User ${userId} not found or has no email`);
      return;
    }

    const title = `New Pull Request in ${repositoryName}`;
    const message = `A new pull request "${pullRequestTitle}" has been created by ${pullRequestAuthor} in repository ${repositoryName}.`;

    // Create notification record
    const notification = await this.createNotification({
      userId,
      type: NotificationType.PULL_REQUEST,
      title,
      message,
      metadata: {
        repositoryName,
        pullRequestTitle,
        pullRequestUrl,
        pullRequestAuthor,
      },
    });

    try {
      // Send email
      await this.emailService.sendPullRequestNotification(
        user.email,
        user.name || user.username,
        repositoryName,
        pullRequestTitle,
        pullRequestUrl,
        pullRequestAuthor,
      );

      // Update notification status
      notification.status = NotificationStatus.SENT;
      await this.notificationRepository.save(notification);
    } catch (error) {
      console.error('Failed to send email notification:', error);
      notification.status = NotificationStatus.FAILED;
      await this.notificationRepository.save(notification);
    }
  }

  async getUserNotifications(userId: string): Promise<Notification[]> {
    return this.notificationRepository.find({
      where: { userId },
      order: { createdAt: 'DESC' },
      take: 50,
    });
  }
}