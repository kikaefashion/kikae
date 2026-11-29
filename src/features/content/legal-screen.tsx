import { View } from 'react-native';

import { DocumentTitle } from '@/components/document-title';
import { LegalDocument } from '@/components/ui/legal-document';
import { ReadingLayout } from '@/components/ui/reading-layout';
import { ScreenHeader } from '@/components/ui/screen-header';
import { PAGE_TITLES } from '@/config/titles';

import { privacy } from './legal/privacy';
import { terms } from './legal/terms';
import type { LegalDocumentData } from './legal/types';

export type LegalDoc = 'terms' | 'privacy';

const DOCUMENTS: Record<LegalDoc, { title: string; document: LegalDocumentData }> = {
  terms: { title: PAGE_TITLES.terms, document: terms },
  privacy: { title: PAGE_TITLES.privacy, document: privacy },
};

export function LegalScreen({ doc }: { doc: LegalDoc }) {
  const entry = DOCUMENTS[doc];

  return (
    <View className="flex-1 bg-canvas">
      <DocumentTitle title={entry.title} />
      <ScreenHeader title={entry.title} backHref="/" />
      <ReadingLayout>
        <LegalDocument document={entry.document} />
      </ReadingLayout>
    </View>
  );
}

