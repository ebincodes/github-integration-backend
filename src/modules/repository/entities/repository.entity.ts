import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany, ManyToOne, JoinColumn } from 'typeorm';
import { User } from '../../user/entities/user.entity';
import { Subscription } from '../../subscription/entities/subscription.entity';

@Entity('repositories')
export class Repository {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  githubId: string;

  @Column()
  name: string;

  @Column()
  fullName: string;

  @Column({ nullable: true, type: 'text' })
  description: string;

  @Column({ default: false })
  private: boolean;

  @Column()
  htmlUrl: string;

  @Column()
  cloneUrl: string;

  @Column({ default: 0 })
  stargazersCount: number;

  @Column({ default: 0 })
  forksCount: number;

  @Column({ nullable: true })
  language: string;

  @Column({ nullable: true })
  webhookId: number;

  @Column()
  ownerId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'ownerId' })
  owner: User;

  @OneToMany(() => Subscription, subscription => subscription.repository)
  subscriptions: Subscription[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}