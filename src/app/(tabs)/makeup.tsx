import { DocumentTitle } from '@/components/document-title';
import { PAGE_TITLES } from '@/config/titles';
import { MakeupScreen } from '@/features/makeup/makeup-screen';

export default function MakeupRoute() {
  return (
    <>
      <DocumentTitle title={PAGE_TITLES.makeup} />
      <MakeupScreen />
    </>
  );
}
