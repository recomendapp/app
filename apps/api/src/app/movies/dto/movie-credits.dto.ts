import { ApiProperty, ApiSchema } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { IsInt, IsString, ValidateNested } from 'class-validator';
import { PersonCompactDto } from '../../persons/dto/persons.dto';
import { IsNullable } from '../../../common/decorators/is-nullable.decorator';
import {
  CursorPaginatedResponseDto,
  CursorPaginationQueryDto,
} from '../../../common/dto/cursor-pagination.dto';

@ApiSchema({ name: 'MovieRole' })
export class MovieRoleDto {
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

@ApiSchema({ name: 'MovieCasting' })
export class MovieCastingDto {
  @ApiProperty()
  @Expose()
  @IsInt()
  movieId!: number;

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

  @ApiProperty({ type: () => [MovieRoleDto] })
  @Expose()
  @ValidateNested({ each: true })
  @Type(() => MovieRoleDto)
  roles!: MovieRoleDto[];
}

@ApiSchema({ name: 'ListInfiniteMovieCastingQuery' })
export class ListInfiniteMovieCastingQueryDto extends CursorPaginationQueryDto {}

@ApiSchema({ name: 'ListInfiniteMovieCasting' })
export class ListInfiniteMovieCastingDto extends CursorPaginatedResponseDto<MovieCastingDto> {
  @ApiProperty({ type: () => [MovieCastingDto] })
  @Type(() => MovieCastingDto)
  @ValidateNested({ each: true })
  @Expose()
  data!: MovieCastingDto[];

  constructor(partial: Partial<ListInfiniteMovieCastingDto>) {
    super(partial);
    Object.assign(this, partial);
  }
}
