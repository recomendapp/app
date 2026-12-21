import { Controller, Get, Query } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { CurrentLocale } from '../../../common/decorators/current-locale.decorator';
import { SupportedLocale } from '@libs/i18n';
import { UiOnboardingService } from './ui-onboarding.service';
import { ListAllUiOnboardingSlidesQueryDto, UiOnboardingSlideDto } from './ui-onboarding.dto';

@ApiTags('UI')
@Controller({
  path: 'ui/onboarding',
  version: '1',
})
export class UiOnboardingController {
  constructor(private readonly uiOnboardingService: UiOnboardingService) {}

  @Get()
  @ApiOkResponse({
    description: "The onboarding tour's slides for an app version and device",
    type: [UiOnboardingSlideDto],
  })
  listAll(
    @Query() query: ListAllUiOnboardingSlidesQueryDto,
    @CurrentLocale() locale: SupportedLocale,
  ): UiOnboardingSlideDto[] {
    return this.uiOnboardingService.listAll(query, locale);
  }
}
