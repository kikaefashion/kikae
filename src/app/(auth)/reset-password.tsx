import { DocumentTitle } from '@/components/document-title';
import { PAGE_TITLES } from '@/config/titles';
import { ResetPasswordScreen } from '@/features/auth/reset-password-screen';

export default function ResetPasswordRoute() {
  return (
    <>
      <DocumentTitle title={PAGE_TITLES.resetPassword} />
      <ResetPasswordScreen />
    </>
  );
}
