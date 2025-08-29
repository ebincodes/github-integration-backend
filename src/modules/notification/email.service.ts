import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as sgMail from '@sendgrid/mail';

@Injectable()
export class EmailService {
  constructor(private configService: ConfigService) {
    sgMail.setApiKey(this.configService.get('SENDGRID_API_KEY'));
  }

  async sendPullRequestNotification(
    to: string,
    userName: string,
    repositoryName: string,
    pullRequestTitle: string,
    pullRequestUrl: string,
    pullRequestAuthor: string,
  ): Promise<void> {
    const msg = {
      to,
      from: this.configService.get('SENDGRID_FROM_EMAIL'),
      subject: `New Pull Request in ${repositoryName}`,
      html: this.generatePullRequestEmailTemplate(
        userName,
        repositoryName,
        pullRequestTitle,
        pullRequestUrl,
        pullRequestAuthor,
      ),
    };

    try {
      await sgMail.send(msg);
      console.log(`Email sent successfully to ${to}`);
    } catch (error) {
      console.error('SendGrid error:', error);
      throw error;
    }
  }

  private generatePullRequestEmailTemplate(
    userName: string,
    repositoryName: string,
    pullRequestTitle: string,
    pullRequestUrl: string,
    pullRequestAuthor: string,
  ): string {
    return `
    <!DOCTYPE html>
    <html>
    <head>
        <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background-color: #24292e; color: white; padding: 20px; text-align: center; }
            .content { padding: 20px; background-color: #f6f8fa; }
            .pr-info { background-color: white; padding: 15px; border-left: 4px solid #0366d6; margin: 15px 0; }
            .button { background-color: #0366d6; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block; margin: 15px 0; }
            .footer { text-align: center; padding: 20px; font-size: 12px; color: #666; }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1>🔔 New Pull Request Notification</h1>
            </div>
            <div class="content">
                <h2>Hello ${userName}!</h2>
                <p>A new pull request has been created in one of your subscribed repositories:</p>
                
                <div class="pr-info">
                    <h3>📦 Repository: ${repositoryName}</h3>
                    <h4>📝 Pull Request: ${pullRequestTitle}</h4>
                    <p><strong>👤 Author:</strong> ${pullRequestAuthor}</p>
                </div>
                
                <a href="${pullRequestUrl}" class="button">View Pull Request →</a>
                
                <p>You're receiving this notification because you subscribed to pull request updates for this repository.</p>
            </div>
            <div class="footer">
                <p>GitHub Integration App | Manage your subscriptions in the app</p>
            </div>
        </div>
    </body>
    </html>
    `;
  }
}