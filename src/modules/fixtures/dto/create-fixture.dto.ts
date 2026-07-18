import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Env } from '@prisma/client';
import { IsEnum, IsObject, IsOptional } from 'class-validator';

export class CreateFixtureDto {
  @ApiProperty({
    type: 'object',
    additionalProperties: true,
    description: 'Arbitrary fixture payload stored as JSON',
  })
  @IsObject()
  payload!: Record<string, unknown>;

  @ApiPropertyOptional({ enum: Env, default: 'demo' })
  @IsOptional()
  @IsEnum(Env)
  env?: Env;
}
