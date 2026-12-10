import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger, ValidationPipe } from '@nestjs/common';
import { AllExceptionsFilter } from './common';
import { apiRateLimit } from './common/rate-limit';
import { allowedOrigins, trustProxyHops } from './common/runtime-config';
import { NestExpressApplication } from '@nestjs/platform-express';
import { Prisma } from '@prisma/client';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.setGlobalPrefix('api');
  app.disable('x-powered-by');
  app.set('trust proxy', trustProxyHops());
  app.enableCors({
    origin: allowedOrigins(),
    exposedHeaders: ['Content-Disposition', 'Retry-After'],
  });
  app.use(apiRateLimit());
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: false,
    }),
  );
  app.useGlobalFilters(new AllExceptionsFilter());

  const port = process.env.PORT || 5000;
  await app.listen(port);
  console.log(`🚀 ImpactTrack Backend API running on http://localhost:${port}/api`);
}
void bootstrap().catch((error: unknown) => {
  if (error instanceof Prisma.PrismaClientInitializationError && error.errorCode === 'P1001') {
    Logger.error(
      'Cannot reach PostgreSQL (P1001). Check that the database is running and reachable, and verify DATABASE_URL.',
      'Bootstrap',
    );
    process.exitCode = 1;
    return;
  }
  throw error;
});
