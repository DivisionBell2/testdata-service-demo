import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { FixtureCatalog, FixtureRecord } from '../../types/fixtures.types';
import { CreateFixtureDto } from './dto/create-fixture.dto';
import { CreateFixtureParams } from './dto/create-fixture.params';
import { TakeFixtureParams } from './dto/take-fixture.params';
import { FixturesService } from './fixtures.service';

@ApiTags('fixtures')
@Controller('fixtures')
export class FixturesController {
  constructor(private readonly fixtures: FixturesService) {}

  @Get('catalog')
  @ApiOperation({ summary: 'Get fixture catalog grouped by kind' })
  getCatalog(): Promise<FixtureCatalog> {
    return this.fixtures.getCatalog();
  }

  @Get(':env/:kind')
  @ApiOperation({ summary: 'Take one available fixture and mark it as used' })
  takeOne(@Param() params: TakeFixtureParams): Promise<FixtureRecord> {
    return this.fixtures.takeOne(params.env, params.kind);
  }

  @Post(':kind')
  @ApiOperation({ summary: 'Create a new fixture of the given kind' })
  create(
    @Param() params: CreateFixtureParams,
    @Body() body: CreateFixtureDto,
  ): Promise<FixtureRecord> {
    return this.fixtures.create(params.kind, body.payload, body.env);
  }
}
