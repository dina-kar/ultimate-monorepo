import { Public } from '@/decorators/public.decorator';
import { Query, Resolver } from '@nestjs/graphql';

@Resolver()
export class HealthResolver {
  @Public()
  @Query(() => String, { name: 'health' })
  health(): string {
    return 'ok';
  }
}