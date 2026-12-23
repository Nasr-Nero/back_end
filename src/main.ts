
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { NextFunction, Request, Response } from 'express';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  if (process.env.NODE_ENV === 'production') {
    const secret = process.env.JWT_SECRET;
    try {
      if (
        !secret ||
        Buffer.byteLength(secret) < 32 ||
        secret.startsWith('replace-')
      ) {
        throw new Error(
          'JWT_SECRET doit contenir au moins 32 octets aléatoires',
        );
      }
      if (!process.env.FRONTEND_ORIGIN && !process.env.CORS_ORIGIN) {
        throw new Error('FRONTEND_ORIGIN (ou CORS_ORIGIN) doit être configuré en production');
      }
    } catch (error) {
      await app.close();
      throw error;
    }
  }

  app.enableShutdownHooks();
  const allowedOrigins = (
    process.env.FRONTEND_ORIGIN || process.env.CORS_ORIGIN || 'http://localhost:3000'
  )
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.enableCors({ origin: allowedOrigins, credentials: true });
  app.use((request: Request, response: Response, next: NextFunction) => {
    const origin = request.headers.origin;
    const isMutation = !['GET', 'HEAD', 'OPTIONS'].includes(request.method);
    if (origin && isMutation && !allowedOrigins.includes(origin)) {
      response.status(403).json({ message: 'Origine non autorisée' });
      return;
    }
    next();
  });

  // Préfixe commun de toutes les routes
  app.setGlobalPrefix('api/v1');

  const uploadDirectory = resolve('uploads');
  await mkdir(uploadDirectory, { recursive: true });

  // Validation automatique des données reçues
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Configuration de Swagger
  const config = new DocumentBuilder()
    .setTitle('TaskD Identity Service')
    .setDescription(
      'API d’authentification et de gestion des utilisateurs',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);

  SwaggerModule.setup('api/docs', app, document);

  // Démarrage du serveur
  const port = process.env.PORT ?? 4000;

  await app.listen(port);

  console.log(`TaskD démarre sur le port ${port}`);
}

void bootstrap();
