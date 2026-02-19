import { SocketModule } from '@/shared/socket/socket.module';
import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { TerminusModule } from '@nestjs/terminus';
import { HealthController } from './health.controller';
import { HealthResolver } from './health.resolver';

@Module({
  imports: [TerminusModule, HttpModule, SocketModule],
  controllers: [HealthController],
  providers: [HealthResolver],
})
export class HealthModule {}
