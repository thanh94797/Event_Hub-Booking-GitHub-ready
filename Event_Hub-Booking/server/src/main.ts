import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { networkInterfaces } from 'node:os';

import { AppModule } from './app.module.js';
import { config } from './config.js';
import { setupApp } from './setup.js';

async function bootstrap() {
  const app = setupApp(await NestFactory.create<NestExpressApplication>(AppModule));
  // Lắng nghe mọi địa chỉ để điện thoại trong cùng mạng Wi-Fi gọi được
  await app.listen(config.port, '0.0.0.0');
  const lan = Object.values(networkInterfaces())
    .flat()
    .filter((n) => n && n.family === 'IPv4' && !n.internal)
    .map((n) => `http://${n!.address}:${config.port}`);
  Logger.log(`EventHub API: http://localhost:${config.port}  ${lan.join('  ')}`, 'Bootstrap');
}
await bootstrap();
