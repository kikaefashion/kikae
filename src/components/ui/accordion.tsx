import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { clsx } from 'tailwind-variants';

import { focusRing, TOUCH_TARGET } from '@/components/ui/constants';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';

export interface AccordionSection {
  question: string;
  answer: string;
}

export interface AccordionProps {
  sections: readonly AccordionSection[];
}

/**
 * Expandable FAQ list (components.md §6). One section open at a time; the
 * question is the `role="button"` header with `aria-expanded` and a chevron.
 */
export function Accordion({ sections }: AccordionProps) {
  const [expanded, setExpanded] = useState<number | null>(null);

  return (
    <View className="gap-8">
      {sections.map((section, index) => {
        const open = expanded === index;
        return (
          <View
            key={section.question}
            className="overflow-hidden rounded-lg border border-line bg-surface"
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={section.question}
              accessibilityState={{ expanded: open }}
              onPress={() => setExpanded(open ? null : index)}
              className={clsx(
                'flex-row items-center justify-between gap-12 px-16 py-12',
                focusRing,
              )}
              style={({ pressed }) => [
                { minHeight: TOUCH_TARGET },
                pressed ? { opacity: 0.7 } : null,
              ]}
            >
              <Text
                variant="callout"
                color="fg"
                weight="medium"
                className="flex-1"
              >
                {section.question}
              </Text>
              <Icon
                name={open ? 'chevron-up' : 'chevron-down'}
                size={20}
                color="icon-muted"
                aria-hidden
              />
            </Pressable>
            {open ? (
              <View className="px-16 pb-16">
                <Text variant="body" color="fg-secondary">
                  {section.answer}
                </Text>
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}
