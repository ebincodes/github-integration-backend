import { Injectable, NotFoundException, ConflictException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository as TypeOrmRepository } from 'typeorm';
import { Subscription } from '../subscription/entities/subscription.entity';
import { Repository } from '../repository/entities/repository.entity';
import { User } from '../user/entities/user.entity';
import { GitHubService } from '../webhook/github.service';

@Injectable()
export class SubscriptionService {
  private readonly logger = new Logger(SubscriptionService.name);

  constructor(
    @InjectRepository(Subscription)
    private subscriptionRepository: TypeOrmRepository<Subscription>,
    @InjectRepository(Repository)
    private repositoryRepository: TypeOrmRepository<Repository>,
    @InjectRepository(User)
    private userRepository: TypeOrmRepository<User>,
    private gitHubService: GitHubService,
  ) {}

  async subscribe(userId: string, repositoryId: string): Promise<Subscription> {
    // Check if user exists
    const user = await this.userRepository.findOne({
      where: { id: userId },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Check if repository exists
    const repository = await this.repositoryRepository.findOne({
      where: { id: repositoryId },
      relations: ['owner'],
    });
    if (!repository) {
      throw new NotFoundException('Repository not found');
    }

    // Check if already subscribed
    const existingSubscription = await this.subscriptionRepository.findOne({
      where: { userId, repositoryId },
    });
    if (existingSubscription) {
      throw new ConflictException('Already subscribed to this repository');
    }

    // Register webhook if not already registered
    if (!repository.webhookId) {
      try {
        // Extract owner and repo name from fullName (format: "owner/repo")
        const [owner, repo] = repository.fullName.split('/');
        
        if (!owner || !repo) {
          this.logger.error(`Invalid repository fullName format: ${repository.fullName}`);
          // Continue with subscription even if webhook registration fails
        } else {
          this.logger.log(`Attempting to register webhook for ${owner}/${repo}`);
          
          // Check if webhook already exists
          const existingWebhook = await this.gitHubService.findExistingWebhook(
            user.accessToken,
            owner,
            repo,
          );

          if (existingWebhook) {
            this.logger.log(`Found existing webhook for ${owner}/${repo} with ID: ${existingWebhook.id}`);
            // Update repository with existing webhook ID
            repository.webhookId = existingWebhook.id;
            await this.repositoryRepository.save(repository);
          } else {
            this.logger.log(`Registering new webhook for ${owner}/${repo}`);
            // Register new webhook
            const webhook = await this.gitHubService.registerWebhook(
              user.accessToken,
              owner,
              repo,
            );
            
            // Update repository with webhook ID
            repository.webhookId = webhook.id;
            await this.repositoryRepository.save(repository);
            this.logger.log(`Successfully registered webhook for ${owner}/${repo} with ID: ${webhook.id}`);
          }
        }
      } catch (error) {
        console.error('Failed to register webhook:', error);
        // Continue with subscription even if webhook registration fails
      }
    }

    const subscription = this.subscriptionRepository.create({
      userId,
      repositoryId,
    });

    return this.subscriptionRepository.save(subscription);
  }

  async unsubscribe(userId: string, repositoryId: string): Promise<void> {
    const subscription = await this.subscriptionRepository.findOne({
      where: { userId, repositoryId },
    });

    if (!subscription) {
      throw new NotFoundException('Subscription not found');
    }

    // Remove the subscription
    await this.subscriptionRepository.remove(subscription);

    // Check if this was the last subscription for the repository
    const remainingSubscriptions = await this.subscriptionRepository.count({
      where: { repositoryId },
    });

    // If no more subscriptions, revoke the webhook
    if (remainingSubscriptions === 0) {
      this.logger.log(`No more subscriptions for repository ${repositoryId}, revoking webhook`);
      try {
        const repository = await this.repositoryRepository.findOne({
          where: { id: repositoryId },
          relations: ['owner'],
        });

        if (repository && repository.webhookId) {
          const user = await this.userRepository.findOne({
            where: { id: userId },
          });

          if (user && user.accessToken) {
            const [owner, repo] = repository.fullName.split('/');
            
            if (owner && repo) {
              this.logger.log(`Revoking webhook for ${owner}/${repo} with ID: ${repository.webhookId}`);
              
              await this.gitHubService.revokeWebhook(
                user.accessToken,
                owner,
                repo,
                repository.webhookId,
              );

              // Clear webhook ID from repository
              repository.webhookId = null;
              await this.repositoryRepository.save(repository);
              this.logger.log(`Successfully revoked webhook for ${owner}/${repo}`);
            } else {
              this.logger.error(`Invalid repository fullName format: ${repository.fullName}`);
            }
          } else {
            this.logger.warn(`User not found or missing access token for webhook revocation`);
          }
        } else {
          this.logger.log(`Repository ${repositoryId} has no webhook to revoke`);
        }
      } catch (error) {
        this.logger.error('Failed to revoke webhook:', error);
        // Continue even if webhook revocation fails
      }
    }
  }

  async getUserSubscriptions(userId: string): Promise<Subscription[]> {
    return this.subscriptionRepository.find({
      where: { userId },
      relations: ['repository', 'repository.owner'],
      order: { createdAt: 'DESC' },
    });
  }

  async getRepositorySubscriptions(repositoryId: string): Promise<Subscription[]> {
    return this.subscriptionRepository.find({
      where: { repositoryId },
      relations: ['user'],
    });
  }

  async isSubscribed(userId: string, repositoryId: string): Promise<boolean> {
    const subscription = await this.subscriptionRepository.findOne({
      where: { userId, repositoryId },
    });
    return !!subscription;
  }
}