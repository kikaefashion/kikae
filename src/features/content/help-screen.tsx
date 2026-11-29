import { Linking, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DocumentTitle } from '@/components/document-title';
import { Accordion } from '@/components/ui/accordion';
import { ListItem } from '@/components/ui/list-item';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Text } from '@/components/ui/text';
import { useToast } from '@/components/ui/toast';
import { PAGE_TITLES } from '@/config/titles';

import { isAllowedContactLink, mailtoLink } from './content';
import { faqs } from './faq-data';
import { SUPPORT_EMAIL } from './support';

export function HelpScreen() {
  const insets = useSafeAreaInsets();
  const toast = useToast();

  const copyAddress = async () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(SUPPORT_EMAIL);
      toast.info('Email copied');
    } else {
      toast.info(SUPPORT_EMAIL);
    }
  };

  const openSupport = async () => {
    const url = mailtoLink(SUPPORT_EMAIL);
    if (!isAllowedContactLink(url)) {
      await copyAddress();
      return;
    }
    try {
      await Linking.openURL(url);
    } catch {
      await copyAddress();
    }
  };

  return (
    <View className="flex-1 bg-canvas">
      <DocumentTitle title={PAGE_TITLES.help} />
      <ScreenHeader title="Help & support" backHref="/" />
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingBottom: insets.bottom + 24,
        }}
      >
        <View
          style={{
            width: '100%',
            maxWidth: 720,
            alignSelf: 'center',
            paddingVertical: 16,
            gap: 24,
          }}
        >
          <Text variant="title-3" color="fg" accessibilityRole="header">
            Frequently asked questions
          </Text>
          <Accordion sections={faqs} />
          <View className="gap-8">
            <Text variant="title-3" color="fg" accessibilityRole="header">
              Contact support
            </Text>
            <View className="overflow-hidden rounded-lg border border-line bg-surface">
              <ListItem
                icon="mail-outline"
                label="Email support"
                onPress={() => void openSupport()}
              />
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
