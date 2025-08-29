import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../user/entities/user.entity';
import { firstValueFrom } from 'rxjs';
import { HttpService } from '@nestjs/axios';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private jwtService: JwtService,
    private httpService: HttpService,
  ) {}

  async validateGitHubUser(profile: any, accessToken: string): Promise<User> {
    
    let email = profile.emails?.[0]?.value;

    // If no email in profile, fetch from API
    if (!email) {
      const response = await firstValueFrom(
        this.httpService.get('https://api.github.com/user/emails', {
          headers: { Authorization: `token ${accessToken}` }
        })
      );
      // find primary, verified email
      const primary = response.data.find((e: any) => e.primary && e.verified);
      email = primary?.email;
    }

    const { id, username, displayName, photos, _json } = profile;
    // Now email, avatarUrl, bio will be set
    const avatarUrl = photos?.[0]?.value || _json.avatar_url;
    const bio = _json.bio;
    let user = await this.userRepository.findOne({
      where: { githubId: id },
    });

    if (!user) {
      user = this.userRepository.create({
        githubId: id,
        username: username,
        email: email,
        avatarUrl: avatarUrl,
        name: displayName,
        bio: _json.bio,
        followers: _json.followers,
        following: _json.following,
        publicRepos: _json.public_repos,
        accessToken,
      });
      await this.userRepository.save(user);
    } else {
      // Update user info
      user.username = username;
      user.email = email;
      user.avatarUrl = avatarUrl;
      user.name = displayName || user.name;
      user.bio = _json.bio;
      user.followers = _json.followers;
      user.following = _json.following;
      user.publicRepos = _json.public_repos;
      user.accessToken = accessToken;
      await this.userRepository.save(user);
    }

    return user;
  }

  async generateJwtToken(user: User): Promise<string> {
    const payload = { sub: user.id, username: user.username };
    return this.jwtService.sign(payload);
  }

  async validateUser(userId: string): Promise<User> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
    });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    return user;
  }
}