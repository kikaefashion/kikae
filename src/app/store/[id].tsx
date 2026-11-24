import { DocumentTitle } from '@/components/document-title';
import { ComingSoonScreen } from '@/components/navigation/screen-layout';
import { PAGE_TITLES } from '@/config/titles';

export default function StoreScreen() {
  return (
    <>
      <DocumentTitle title={PAGE_TITLES.store} />
      <ComingSoonScreen title={PAGE_TITLES.store} />
    </>
  );
}