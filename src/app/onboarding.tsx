import { DocumentTitle } from '@/components/document-title';
import { PAGE_TITLES } from '@/config/titles';
import { OnboardingScreen } from '@/features/onboarding/onboarding-screen';

export default function OnboardingRoute() {
  return (
    <>
      <DocumentTitle title={PAGE_TITLES.onboarding} />
      <OnboardingScreen />
    </>
  );
}
