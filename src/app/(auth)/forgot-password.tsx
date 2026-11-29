import { DocumentTitle } from '@/components/document-title';
import { PAGE_TITLES } from '@/config/titles';
import { ForgotPasswordScreen } from '@/features/auth/forgot-password-screen';

export default function ForgotPasswordRoute() {
  return (
    <>
      <DocumentTitle title={PAGE_TITLES.forgotPassword} />
      <ForgotPasswordScreen />
    </>
  );
}
