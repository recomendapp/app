import { ApiProperty, ApiPropertyOptional, ApiSchema } from '@nestjs/swagger';
import { Expose, Transform, Type } from 'class-transformer';
import { Matches, ValidateNested } from 'class-validator';
import { getAssetUrl } from '../../../utils/get-asset-url';

const NAME = /^[a-z0-9-]{1,32}$/;

@ApiSchema({ name: 'ListAllUiOnboardingSlidesQuery' })
export class ListAllUiOnboardingSlidesQueryDto {
  @ApiProperty({
    example: '1.19.0',
    description: "The app's version, as released (an OTA update's, not the store binary's)",
  })
  @Matches(/^\d+\.\d+\.\d+$/)
  version!: string;

  @ApiProperty({ example: 'ios', description: 'ios or android; other values get no images yet' })
  @Matches(NAME)
  platform!: string;

  @ApiProperty({
    example: 'iphone',
    description:
      "The device's form: iphone, ipad or iphone-duo on iOS, phone or tablet on Android. An unknown one gets its platform's base device.",
  })
  @Matches(NAME)
  device!: string;
}

@ApiSchema({ name: 'UiOnboardingSlideImages' })
export class UiOnboardingSlideImagesDto {
  @ApiProperty({ description: 'Full URL to the image for the dark theme' })
  @Expose()
  @Transform(({ value }) => getAssetUrl(value))
  dark!: string;

  @ApiPropertyOptional({
    description: 'Full URL to the image for the light theme, when there is one',
  })
  @Expose()
  @Transform(({ value }) => getAssetUrl(value))
  light?: string | null;

  constructor(data: UiOnboardingSlideImagesDto) {
    Object.assign(this, data);
  }
}

@ApiSchema({ name: 'UiOnboardingSlide' })
export class UiOnboardingSlideDto {
  @ApiProperty({ example: 'tracking' })
  @Expose()
  key!: string;

  @ApiProperty({ example: 'Discover, rate, and share your favorite films & series.' })
  @Expose()
  text!: string;

  @ApiProperty({ type: () => UiOnboardingSlideImagesDto })
  @Expose()
  @ValidateNested()
  @Type(() => UiOnboardingSlideImagesDto)
  images!: UiOnboardingSlideImagesDto;

  constructor(data: UiOnboardingSlideDto) {
    Object.assign(this, data);
  }
}
