import { ConflictException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async createUser(email: string, password: string) {
    try {
      const user = await this.prisma.user.create({
        data: {
          email,
          password,
        },
      });
      return this.serializeUser(user);
    } catch (err) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === 'P2002'
      ) {
        throw new ConflictException(
          'Cet e-mail est déjà utilisé. Utilisez « Se connecter » avec ce compte.',
        );
      }
      throw err;
    }
  }

  async findByEmail(email: string) {
    return this.prisma.user.findUnique({
      where: { email },
    });
  }

  async findById(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
    });
    if (!user) return null;
    return this.serializeUser(user);
  }

  async updateUser(id: string, data: { email?: string; avatar?: string }) {
    const user = await this.prisma.user.update({
      where: { id },
      data,
    });
    return this.serializeUser(user);
  }

  async updatePassword(id: string, passwordHash: string) {
    const user = await this.prisma.user.update({
      where: { id },
      data: { password: passwordHash },
    });
    return this.serializeUser(user);
  }

  async updateQuotaUsed(id: string, bytesChange: number) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: { quotaUsed: true },
    });
    if (!user) return;

    const newQuota = BigInt(user.quotaUsed) + BigInt(bytesChange);

    await this.prisma.user.update({
      where: { id },
      data: {
        quotaUsed: newQuota < 0n ? 0n : newQuota,
      },
    });
  }

  serializeUser(user: any) {
    if (!user) return null;
    const { password, quotaUsed, ...result } = user;
    return {
      ...result,
      quotaUsed: Number(quotaUsed),
    };
  }
}