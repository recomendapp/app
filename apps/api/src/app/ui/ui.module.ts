import { Module } from '@nestjs/common';
import { UiBackgroundsModule } from './backgrounds/ui-backgrounds.module';
import { UiFeaturesModule } from './features/ui-features.module';
import { UiOnboardingModule } from './onboarding/ui-onboarding.module';

@Module({
  imports: [UiBackgroundsModule, UiFeaturesModule, UiOnboardingModule],
})
export class UiModule {}
