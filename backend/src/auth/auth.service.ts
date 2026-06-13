import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { UsersService } from '../users/users.service';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { OAuth2Client } from 'google-auth-library';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
  ) {}

  async register(email: string, password: string) {
    const normalizedEmail = email.trim().toLowerCase();
    const existing = await this.usersService.findByEmail(normalizedEmail);
    if (existing) {
      throw new ConflictException(
        'Cet e-mail est déjà utilisé. Utilisez « Se connecter » avec ce compte.',
      );
    }

    const hash = await bcrypt.hash(password, 10);
    const user = await this.usersService.createUser(normalizedEmail, hash);
    return this.signToken(user.id, user.email);
  }

  async login(email: string, password: string) {
    const user = await this.usersService.findByEmail(email.trim().toLowerCase());

    if (!user) {
      throw new UnauthorizedException('E-mail ou mot de passe incorrect');
    }

    const valid = await bcrypt.compare(password, user.password);

    if (!valid) {
      throw new UnauthorizedException('E-mail ou mot de passe incorrect');
    }

    return this.signToken(user.id, user.email);
  }

  async googleLogin(idToken: string) {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    if (!clientId) {
      throw new BadRequestException(
        'GOOGLE_CLIENT_ID non configuré. Consultez le fichier .env.example.',
      );
    }

    const client = new OAuth2Client(clientId);
    const ticket = await client.verifyIdToken({
      idToken,
      audience: clientId,
    });
    const payload = ticket.getPayload();

    if (!payload?.email) {
      throw new UnauthorizedException('Token Google invalide');
    }

    return this.oauthLogin(payload.email, payload.picture);
  }

  async oauthLogin(email: string, avatar?: string) {
    let user = await this.usersService.findByEmail(email);
    
    if (!user) {
      // Création automatique de l'utilisateur lors de la première connexion OAuth2
      const randomPassword = await bcrypt.hash(Math.random().toString(36), 10);
      const newUser = await this.usersService.createUser(email, randomPassword);
      user = await this.usersService.findByEmail(email);
      
      if (avatar) {
        await this.usersService.updateUser(newUser.id, { avatar });
      }
    }

    if (!user) {
      throw new UnauthorizedException('Impossible de créer ou récupérer le profil utilisateur.');
    }

    return this.signToken(user.id, user.email);
  }

  private signToken(userId: string, email: string) {
    return {
      access_token: this.jwtService.sign({
        sub: userId,
        email,
      }),
    };
  }
}