import { ValidationPipe } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';

import { uploadRoot } from './uploads/uploads.controller.js';

/** Cấu hình chung cho app thật và app trong test e2e. */
export function setupApp(app: NestExpressApplication) {
  app.enableCors({ origin: true, credentials: true });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true, forbidUnknownValues: false }));
  app.useStaticAssets(uploadRoot, { prefix: '/uploads/', maxAge: '7d' });
  app.set('trust proxy', true);
  app.enableShutdownHooks();
  return app;
}
