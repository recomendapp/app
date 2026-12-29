import { Module } from '@nestjs/common';
import { UiOnboardingController } from './ui-onboarding.controller';
import { UiOnboardingService } from './ui-onboarding.service';

@Module({
  controllers: [UiOnboardingController],
  providers: [UiOnboardingService],
})
export class UiOnboardingModule {}
