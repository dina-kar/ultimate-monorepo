import { IsString, MaxLength, MinLength } from 'class-validator';

export class CreatePostDto {
  @IsString()
  @MinLength(1)
  @MaxLength(256)
  title: string;

  @IsString()
  @MinLength(1)
  @MaxLength(256)
  content: string;
}
