import { Global, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import { REDIS_CLIENT } from './redis.constants';
import { RedisService } from './redis.service';

@Global()
@Module({
  imports: [ConfigModule],
  providers: [
    {
      provide: REDIS_CLIENT,
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const redisUrl = configService.get<string>('REDIS_URL');
        const tlsEnabled =
          configService.get<string>('REDIS_TLS') === 'true' ||
          redisUrl?.startsWith('rediss://');

        const redisOptions = redisUrl
          ? (() => {
              const parsedUrl = new URL(redisUrl);

              return {
                host: parsedUrl.hostname,
                port: Number(parsedUrl.port),
                username: decodeURIComponent(parsedUrl.username),
                password: decodeURIComponent(parsedUrl.password),
                ...(parsedUrl.protocol === 'rediss:' ? { tls: {} } : {}),
              };
            })()
          : {
              host: configService.getOrThrow<string>('REDIS_HOST'),
              port: Number(configService.getOrThrow<string>('REDIS_PORT')),
              username: configService.get<string>('REDIS_USERNAME'),
              password: configService.get<string>('REDIS_PASSWORD'),
              ...(tlsEnabled ? { tls: {} } : {}),
              connectTimeout: 10000,
              maxRetriesPerRequest: null,
            };

        const redis = new Redis({
          ...redisOptions,
          connectTimeout: 10000,
          maxRetriesPerRequest: null,
        });

        redis.on('ready', () => console.log('Redis is ready'));
        redis.on('error', (error) =>
          console.error('Redis connection error:', error.message),
        );
        redis.on('close', () => console.warn('Redis connection closed'));

        return redis;
      },
    },
    RedisService,
  ],
  exports: [REDIS_CLIENT, RedisService],
})
export class RedisModule {}
