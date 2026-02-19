import { GlobalConfig } from '@/config/config.type';
import { createKeyv } from '@keyv/redis';
import { ConfigService } from '@nestjs/config';

async function useCacheFactory(config: ConfigService<GlobalConfig>) {
  const redisConfig = config.getOrThrow('redis', {
    infer: true,
  });

  const protocol = redisConfig.tls ? 'rediss' : 'redis';
  const host = redisConfig.host;
  const port = redisConfig.port;
  const password = redisConfig.password;

  const authPrefix = password ? `:${encodeURIComponent(password)}@` : '';

  const redisUri = `${protocol}://${authPrefix}${host}:${port}`;

  return {
    stores: [createKeyv(redisUri)],
  };
}

export default useCacheFactory;
