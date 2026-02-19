import { PrismaService } from '@/database/prisma/prisma.service';
import { MailService } from '@/shared/mail/mail.service';
import { Injectable, Logger } from '@nestjs/common';
import {
  EmailVerificationJob,
  ResetPasswordJob,
  SignInMagicLinkJob,
} from './email.type';

@Injectable()
export class EmailQueueService {
  private logger = new Logger(this.constructor.name);

  constructor(
    private readonly mailService: MailService,
    private readonly prisma: PrismaService,
  ) {}

  private async findUserEmailById(userId: string) {
    const rows = await this.prisma.$queryRaw<{ email: string }[]>`
      SELECT email
      FROM "user"
      WHERE id = ${userId}::uuid
      LIMIT 1
    `;

    return rows[0]?.email;
  }

  private async findUserEmailByEmail(email: string) {
    const rows = await this.prisma.$queryRaw<{ email: string }[]>`
      SELECT email
      FROM "user"
      WHERE email = ${email}
      LIMIT 1
    `;

    return rows[0]?.email;
  }

  async verifyEmail(data: EmailVerificationJob['data']): Promise<void> {
    const email = await this.findUserEmailById(data.userId);
    if (!email) {
      this.logger.error(`User id = ${data.userId} does not exist.`);
      return;
    }
    await this.mailService.sendEmailVerificationMail({
      email,
      url: data.url,
    });
  }

  async sendMagicLink(data: SignInMagicLinkJob['data']): Promise<void> {
    const email = await this.findUserEmailByEmail(data.email);
    if (!email) {
      return;
    }
    await this.mailService.sendAuthMagicLinkMail({
      email,
      url: data.url,
    });
  }

  async resetPassword(data: ResetPasswordJob['data']): Promise<void> {
    const email = await this.findUserEmailById(data.userId);
    if (!email) {
      return;
    }
    await this.mailService.sendResetPasswordMail({
      email,
      url: data.url,
    });
  }
}
