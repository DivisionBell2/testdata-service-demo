import { ApiProperty } from '@nestjs/swagger';
import { Env } from '@prisma/client';
import { IsEnum } from 'class-validator';
import { FixtureKind } from '../../../types/enums/fixture-kind.enum';

export class TakeFixtureParams {
  @ApiProperty({ enum: Env, description: 'Target environment' })
  @IsEnum(Env)
  env!: Env;

  @ApiProperty({ enum: FixtureKind, description: 'Fixture kind to take' })
  @IsEnum(FixtureKind)
  kind!: FixtureKind;
}
