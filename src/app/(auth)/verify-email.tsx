import { DocumentTitle } from '@/components/document-title';
import { PAGE_TITLES } from '@/config/titles';
import { VerifyEmailScreen } from '@/features/auth/verify-email-screen';

export default function VerifyEmailRoute() {
  return (
    <>
      <DocumentTitle title={PAGE_TITLES.verifyEmail} />
      <VerifyEmailScreen />
    </>
  );
}
