import { Controller, Post, Body, Headers, RawBodyRequest, Req } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { WebhookService } from './webhook.service';

@ApiTags('webhook')
@Controller('webhook')
export class WebhookController {
  constructor(private webhookService: WebhookService) {}

  @Post('github')
  @ApiOperation({ summary: 'Handle GitHub webhook events' })
  async handleGitHubWebhook(
    @Headers('x-github-event') event: string,
    @Headers('x-hub-signature-256') signature: string,
    @Req() request: RawBodyRequest<Request>,
    @Body() payload: any,
  ): Promise<{ message: string }> {
    // Validate required headers
    if (!event) {
      console.error('Missing x-github-event header');
      return { message: 'Missing event header' };
    }

    // Verify webhook signature
    const rawBody = request.rawBody?.toString() || JSON.stringify(payload);
    const isValid = this.webhookService.verifyGitHubWebhook(rawBody, signature);
    
    if (!isValid) {
      console.error('Invalid webhook signature or missing signature');
      return { message: 'Invalid or missing signature' };
    }

    // Handle different event types
    switch (event) {
      case 'pull_request':
        await this.webhookService.handlePullRequestEvent(payload);
        break;
      default:
        console.log(`Unhandled event type: ${event}`);
    }

    return { message: 'Webhook processed successfully' };
  }
}