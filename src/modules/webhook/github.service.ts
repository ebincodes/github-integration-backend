import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class GitHubService {
  private readonly logger = new Logger(GitHubService.name);
  private readonly webhookUrl: string;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    this.webhookUrl = this.configService.get('WEBHOOK_URL') || 'https://7a3107ad047b.ngrok-free.app/webhook/github';
  }

  async registerWebhook(
    accessToken: string,
    owner: string,
    repo: string,
  ): Promise<{ id: number; url: string }> {
    try {
      const webhookData = {
        name: 'web',
        active: true,
        events: ['pull_request'],
        config: {
          url: this.webhookUrl,
          content_type: 'json',
          insecure_ssl: '0',
        },
      };

      const response = await firstValueFrom(
        this.httpService.post(
          `https://api.github.com/repos/${owner}/${repo}/hooks`,
          webhookData,
          {
            headers: {
              Authorization: `token ${accessToken}`,
              Accept: 'application/vnd.github.v3+json',
              'User-Agent': 'GitHub-Integration-App',
            },
          },
        ),
      );

      const webhook = response.data;
      this.logger.log(`Webhook registered for ${owner}/${repo} with ID: ${webhook.id}`);

      return {
        id: webhook.id,
        url: webhook.config.url,
      };
    } catch (error) {
      this.logger.error(`Failed to register webhook for ${owner}/${repo}:`, error.response?.data || error.message);
      throw new Error(`Failed to register webhook: ${error.response?.data?.message || error.message}`);
    }
  }

  async revokeWebhook(
    accessToken: string,
    owner: string,
    repo: string,
    webhookId: number,
  ): Promise<void> {
    try {
      await firstValueFrom(
        this.httpService.delete(
          `https://api.github.com/repos/${owner}/${repo}/hooks/${webhookId}`,
          {
            headers: {
              Authorization: `token ${accessToken}`,
              Accept: 'application/vnd.github.v3+json',
              'User-Agent': 'GitHub-Integration-App',
            },
          },
        ),
      );

      this.logger.log(`Webhook revoked for ${owner}/${repo} with ID: ${webhookId}`);
    } catch (error) {
      this.logger.error(`Failed to revoke webhook for ${owner}/${repo}:`, error.response?.data || error.message);
      throw new Error(`Failed to revoke webhook: ${error.response?.data?.message || error.message}`);
    }
  }

  async getWebhooks(
    accessToken: string,
    owner: string,
    repo: string,
  ): Promise<Array<{ id: number; config: { url: string } }>> {
    try {
      const response = await firstValueFrom(
        this.httpService.get(
          `https://api.github.com/repos/${owner}/${repo}/hooks`,
          {
            headers: {
              Authorization: `token ${accessToken}`,
              Accept: 'application/vnd.github.v3+json',
              'User-Agent': 'GitHub-Integration-App',
            },
          },
        ),
      );

      return response.data;
    } catch (error) {
      this.logger.error(`Failed to get webhooks for ${owner}/${repo}:`, error.response?.data || error.message);
      throw new Error(`Failed to get webhooks: ${error.response?.data?.message || error.message}`);
    }
  }

  async findExistingWebhook(
    accessToken: string,
    owner: string,
    repo: string,
  ): Promise<{ id: number; url: string } | null> {
    try {
      const webhooks = await this.getWebhooks(accessToken, owner, repo);
      const existingWebhook = webhooks.find(
        (webhook) => webhook.config.url === this.webhookUrl,
      );

      return existingWebhook ? { id: existingWebhook.id, url: existingWebhook.config.url } : null;
    } catch (error) {
      this.logger.error(`Failed to find existing webhook for ${owner}/${repo}:`, error.message);
      return null;
    }
  }
}
