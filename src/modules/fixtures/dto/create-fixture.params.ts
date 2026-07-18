import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';
import { FixtureKind } from '../../../types/enums/fixture-kind.enum';

export class CreateFixtureParams {
  @ApiProperty({ enum: FixtureKind, description: 'Fixture kind to create' })
  @IsEnum(FixtureKind)
  kind!: FixtureKind;
}
