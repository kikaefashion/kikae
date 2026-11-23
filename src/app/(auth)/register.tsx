import { DocumentTitle } from '@/components/document-title';
import { PAGE_TITLES } from '@/config/titles';
import { RegisterScreen } from '@/features/auth/register-screen';

export default function RegisterRoute() {
  return (
    <>
      <DocumentTitle title={PAGE_TITLES.register} />
      <RegisterScreen />
    </>
  );
}
