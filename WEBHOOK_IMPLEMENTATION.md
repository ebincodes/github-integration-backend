# Webhook Implementation for GitHub Integration

This document explains how webhooks are automatically managed when users subscribe to or unsubscribe from GitHub repositories.

## Overview

The system automatically registers GitHub webhooks when the first user subscribes to a repository and revokes them when the last user unsubscribes. This ensures that webhooks are only active when needed and prevents unnecessary API calls to GitHub.

## How It Works

### 1. Webhook Registration (During Subscription)

When a user subscribes to a repository:

1. **Check Existing Webhook**: The system first checks if a webhook already exists for the repository
2. **Register New Webhook**: If no webhook exists, it creates a new one via GitHub's API
3. **Store Webhook ID**: The webhook ID is stored in the repository entity for future reference
4. **Continue Subscription**: The subscription is created regardless of webhook success/failure

### 2. Webhook Revocation (During Unsubscription)

When a user unsubscribes from a repository:

1. **Remove Subscription**: The user's subscription is removed from the database
2. **Check Remaining Subscriptions**: Count how many users are still subscribed
3. **Revoke Webhook**: If no users remain subscribed, the webhook is revoked via GitHub's API
4. **Clear Webhook ID**: The webhook ID is removed from the repository entity

## Configuration

### Environment Variables

Add the following to your `.env` file:

```bash
# Webhook URL (your ngrok or public endpoint)
WEBHOOK_URL=https://7a3107ad047b.ngrok-free.app/webhook/github

# Webhook secret for signature verification
WEBHOOK_SECRET=your-webhook-secret-here
```

### Webhook Events

The system currently handles:
- `pull_request` events (when PRs are opened, updated, etc.)

## API Endpoints

### GitHub Webhook Endpoint
- **URL**: `/webhook/github`
- **Method**: POST
- **Headers**: 
  - `x-github-event`: Event type (e.g., "pull_request")
  - `x-hub-signature-256`: Webhook signature for verification

## Database Changes

A new column has been added to the `repositories` table:
- `webhookId`: Stores the GitHub webhook ID for the repository

## Error Handling

- **Webhook Registration Failure**: Subscription continues even if webhook creation fails
- **Webhook Revocation Failure**: Unsubscription continues even if webhook deletion fails
- **Invalid Repository Format**: Logs error but continues with operation
- **Missing Access Token**: Logs warning and skips webhook operations

## Security

- Webhook signatures are verified using the `WEBHOOK_SECRET`
- Only authenticated users can subscribe/unsubscribe
- Webhook operations use the user's GitHub access token

## Monitoring

The system logs all webhook operations:
- Webhook registration attempts and results
- Webhook revocation attempts and results
- Error conditions and failures

## Testing

To test the webhook functionality:

1. Start your application
2. Subscribe to a repository (webhook should be registered)
3. Check GitHub repository settings for the webhook
4. Unsubscribe from the repository (webhook should be revoked if no other subscribers)

## Troubleshooting

### Common Issues

1. **Webhook Registration Fails**
   - Check user's GitHub access token
   - Verify repository permissions
   - Check GitHub API rate limits

2. **Webhook Not Receiving Events**
   - Verify webhook URL is accessible
   - Check webhook secret configuration
   - Ensure repository has proper permissions

3. **Database Errors**
   - Check database connection
   - Verify entity synchronization
   - Check for missing relations

### Debug Logs

Enable debug logging to see detailed webhook operations:
```typescript
// In your main.ts or configuration
process.env.LOG_LEVEL = 'debug';
```
