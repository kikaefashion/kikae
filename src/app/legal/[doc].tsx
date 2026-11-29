import { useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { DocumentTitle } from '@/components/document-title';
import { EmptyState } from '@/components/ui/empty-state';
import { ScreenHeader } from '@/components/ui/screen-header';
import { PAGE_TITLES } from '@/config/titles';
import { LegalScreen, type LegalDoc } from '@/features/content/legal-screen';

const ALLOWED: readonly LegalDoc[] = ['terms', 'privacy'];

export default function LegalRoute() {
  const { doc } = useLocalSearchParams<{ doc: string }>();

  if (!ALLOWED.includes(doc as LegalDoc)) {
    return (
      <View className="flex-1 bg-canvas">
        <DocumentTitle title={PAGE_TITLES.help} />
        <ScreenHeader title="" backHref="/" />
        <EmptyState title="Page not found" />
      </View>
    );
  }

  return <LegalScreen doc={doc as LegalDoc} />;
}
