import { View } from 'react-native';

import { Text, type TextVariant } from '@/components/ui/text';
import type {
  LegalBlock,
  LegalDocumentData,
} from '@/features/content/legal/types';

export interface LegalDocumentProps {
  document: LegalDocumentData;
}

const headingVariant: Record<number, TextVariant> = {
  2: 'title-2',
  3: 'title-3',
  4: 'headline',
};

/**
 * Long-form legal content (components.md §6): an h1 title, optional "Last
 * updated" date, and a heading/paragraph/list hierarchy. Rendered with the
 * shared `Text` component, so no raw HTML is ever emitted.
 */
export function LegalDocument({ document }: LegalDocumentProps) {
  return (
    <View className="gap-16">
      <Text variant="title-1" color="fg" accessibilityRole="header">
        {document.title}
      </Text>
      {document.lastUpdated ? (
        <Text variant="footnote" color="fg-muted">
          Last updated {document.lastUpdated}
        </Text>
      ) : null}
      {document.blocks.map((block, index) => renderBlock(block, index))}
    </View>
  );
}

function renderBlock(block: LegalBlock, index: number) {
  switch (block.kind) {
    case 'heading':
      return (
        <Text
          key={index}
          variant={headingVariant[block.level]}
          color="fg"
          accessibilityRole="header"
          className="pt-8"
        >
          {block.text}
        </Text>
      );
    case 'paragraph':
      return (
        <Text key={index} variant="body" color="fg-secondary">
          {block.text}
        </Text>
      );
    case 'list':
      return (
        <View key={index} className="gap-8">
          {block.items.map((item, itemIndex) => (
            <View key={itemIndex} className="flex-row gap-8">
              <Text variant="body" color="fg-muted">
                {block.ordered ? `${itemIndex + 1}.` : '\u2022'}
              </Text>
              <Text variant="body" color="fg-secondary" className="flex-1">
                {item}
              </Text>
            </View>
          ))}
        </View>
      );
  }
}
