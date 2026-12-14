import { ApiProperty, ApiSchema } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { IsInt, IsString, ValidateNested } from 'class-validator';
import { PersonCompactDto } from '../../persons/dto/persons.dto';
import { IsNullable } from '../../../common/decorators/is-nullable.decorator';
import {
  CursorPaginatedResponseDto,
  CursorPaginationQueryDto,
} from '../../../common/dto/cursor-pagination.dto';

@ApiSchema({ name: 'TvSeriesRole' })
export class TvSeriesRoleDto {
  @ApiProperty({ nullable: true })
  @Expose()
  @IsNullable()
  @IsString()
  character!: string | null;

  @ApiProperty()
  @Expose()
  @IsInt()
  order!: number;
}

@ApiSchema({ name: 'TvSeriesCasting' })
export class TvSeriesCastingDto {
  @ApiProperty()
  @Expose()
  @IsInt()
  tvSeriesId!: number;

  @ApiProperty()
  @Expose()
  @IsInt()
  personId!: number;

  @ApiProperty({
    description: 'The primary ordering index for this actor',
    nullable: true,
  })
  @Expose()
  @IsNullable()
  @IsInt()
  order!: number | null;

  @ApiProperty({ type: () => PersonCompactDto })
  @Expose()
  @ValidateNested()
  @Type(() => PersonCompactDto)
  person!: PersonCompactDto;

  @ApiProperty({ type: () => [TvSeriesRoleDto] })
  @Expose()
  @ValidateNested({ each: true })
  @Type(() => TvSeriesRoleDto)
  roles!: TvSeriesRoleDto[];
}

@ApiSchema({ name: 'ListInfiniteTvSeriesCastingQuery' })
export class ListInfiniteTvSeriesCastingQueryDto extends CursorPaginationQueryDto {}

@ApiSchema({ name: 'ListInfiniteTvSeriesCasting' })
export class ListInfiniteTvSeriesCastingDto extends CursorPaginatedResponseDto<TvSeriesCastingDto> {
  @ApiProperty({ type: () => [TvSeriesCastingDto] })
  @Type(() => TvSeriesCastingDto)
  @ValidateNested({ each: true })
  @Expose()
  data!: TvSeriesCastingDto[];

  constructor(partial: Partial<ListInfiniteTvSeriesCastingDto>) {
    super(partial);
    Object.assign(this, partial);
  }
}
