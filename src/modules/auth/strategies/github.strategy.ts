import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-github2';
import { AuthService } from '../auth.service';

@Injectable()
export class GitHubStrategy extends PassportStrategy(Strategy, 'github') {
  constructor(
    private configService: ConfigService,
    private authService: AuthService,
  ) {
    super({
      clientID: configService.get('GITHUB_CLIENT_ID'),
      clientSecret: configService.get('GITHUB_CLIENT_SECRET'),
      callbackURL: configService.get('GITHUB_CALLBACK_URL'),
      scope: ['read:user','user:email', 'repo', 'admin:repo_hook'],
    });
  }

  async validate(accessToken: string, refreshToken: string, profile: any) {
    console.log('GitHub profile:', JSON.stringify(profile, null, 2));
    const user = await this.authService.validateGitHubUser(profile, accessToken);
    return user;
  }
}