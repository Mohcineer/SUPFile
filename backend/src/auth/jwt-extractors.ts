import { Request } from 'express';
import { ExtractJwt } from 'passport-jwt';

export const jwtExtractors = ExtractJwt.fromExtractors([
  ExtractJwt.fromAuthHeaderAsBearerToken(),
  (req: Request): string | null => {
    const token = req?.query?.access_token;
    return typeof token === 'string' ? token : null;
  },
]);
