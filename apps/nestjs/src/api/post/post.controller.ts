import { AuthGuard } from '@/auth/auth.guard';
import { Public } from '@/decorators/public.decorator';
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CreatePostDto } from './dto/create-post.dto';
import { PostService } from './post.service';

@ApiTags('posts')
@Controller({
  path: 'posts',
  version: '1',
})
export class PostController {
  constructor(private readonly postService: PostService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'List latest posts' })
  @ApiResponse({ status: 200, description: 'Posts fetched successfully' })
  async list() {
    return this.postService.list();
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Get post by id' })
  @ApiResponse({ status: 200, description: 'Post fetched successfully' })
  @ApiResponse({ status: 404, description: 'Post not found' })
  async byId(@Param('id', ParseUUIDPipe) id: string) {
    return this.postService.byId(id);
  }

  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @Post()
  @ApiOperation({ summary: 'Create post' })
  @ApiResponse({ status: 201, description: 'Post created successfully' })
  async create(@Body() payload: CreatePostDto) {
    return this.postService.create(payload);
  }

  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @Delete(':id')
  @ApiOperation({ summary: 'Delete post' })
  @ApiResponse({ status: 200, description: 'Post deleted successfully' })
  @ApiResponse({ status: 404, description: 'Post not found' })
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.postService.remove(id);
  }
}
