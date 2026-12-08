import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { AllExceptionsFilter } from './common';
import { apiRateLimit } from './common/rate-limit';
import { allowedOrigins, trustProxyHops } from './common/runtime-config';
import { NestExpressApplication } from '@nestjs/platform-express';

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
bootstrap();
