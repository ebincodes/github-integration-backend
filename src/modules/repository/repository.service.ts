import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository as TypeOrmRepository } from 'typeorm';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { Repository } from '../repository/entities/repository.entity';
import { User } from '../user/entities/user.entity';

@Injectable()
export class RepositoryService {
  constructor(
    @InjectRepository(Repository)
    private repositoryRepository: TypeOrmRepository<Repository>,
    @InjectRepository(User)
    private userRepository: TypeOrmRepository<User>,
    private httpService: HttpService,
  ) {}

  async syncUserRepositories(userId: string): Promise<Repository[]> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    try {
      // Fetch repositories from GitHub API
      const response: any = await firstValueFrom(
        this.httpService.get('https://api.github.com/user/repos', {
          headers: {
            Authorization: `token ${user.accessToken}`,
            Accept: 'application/vnd.github.v3+json',
          },
          params: {
            type: 'all',
            sort: 'updated',
            per_page: 100,
          },
        }),
      );

      const githubRepos = response?.data || {};
      const repositories: Repository[] = [];

      for (const repo of githubRepos) {
        let existingRepo = await this.repositoryRepository.findOne({
          where: { githubId: repo.id.toString() },
        });

        if (!existingRepo) {
          existingRepo = this.repositoryRepository.create({
            githubId: repo.id.toString(),
            name: repo.name,
            fullName: repo.full_name,
            description: repo.description,
            private: repo.private,
            htmlUrl: repo.html_url,
            cloneUrl: repo.clone_url,
            stargazersCount: repo.stargazers_count,
            forksCount: repo.forks_count,
            language: repo.language,
            ownerId: userId,
          });
        } else {
          // Update existing repository
          existingRepo.name = repo.name;
          existingRepo.fullName = repo.full_name;
          existingRepo.description = repo.description;
          existingRepo.private = repo.private;
          existingRepo.htmlUrl = repo.html_url;
          existingRepo.cloneUrl = repo.clone_url;
          existingRepo.stargazersCount = repo.stargazers_count;
          existingRepo.forksCount = repo.forks_count;
          existingRepo.language = repo.language;
        }

        await this.repositoryRepository.save(existingRepo);
        repositories.push(existingRepo);
      }

      return repositories;
    } catch (error) {
      console.error('Error syncing repositories:', error);
      throw new Error('Failed to sync repositories from GitHub');
    }
  }

  async getUserRepositories(userId: string): Promise<Repository[]> {
    return this.repositoryRepository.find({
      where: { ownerId: userId },
      order: { updatedAt: 'DESC' },
    });
  }

  async findById(id: string): Promise<Repository> {
    const repository = await this.repositoryRepository.findOne({
      where: { id },
      relations: ['owner', 'subscriptions'],
    });

    if (!repository) {
      throw new NotFoundException('Repository not found');
    }

    return repository;
  }

  async findByGithubId(githubId: string): Promise<Repository> {
    const repository = await this.repositoryRepository.findOne({
      where: { githubId },
      relations: ['owner', 'subscriptions'],
    });

    if (!repository) {
      throw new NotFoundException('Repository not found');
    }

    return repository;
  }
}