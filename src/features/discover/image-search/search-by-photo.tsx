import { useState } from 'react';
import { Platform, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { IconButton } from '@/components/ui/icon-button';
import { Sheet } from '@/components/ui/sheet';

import type { PickSource } from './picker';

interface SearchByPhotoProps {
  onPick: (source: PickSource) => void;
  /** Disables the trigger while a request is already in flight. */
  disabled?: boolean;
}

/**
 * The camera button next to the search input. On phone it opens a Sheet with
 * "Take photo" / "Choose from library"; on web it opens the file chooser
 * directly (no camera, no sheet).
 */
export function SearchByPhoto({ onPick, disabled }: SearchByPhotoProps) {
  const [open, setOpen] = useState(false);

  const handlePress = () => {
    if (Platform.OS === 'web') {
      onPick('library');
      return;
    }
    setOpen(true);
  };

  return (
    <>
      <IconButton
        icon="camera-outline"
        label="Search by photo"
        disabled={disabled}
        onPress={handlePress}
      />
      {Platform.OS !== 'web' ? (
        <Sheet
          visible={open}
          onClose={() => setOpen(false)}
          label="Search by photo"
          title="Search by photo"
        >
          <View className="gap-8">
            <Button
              variant="secondary"
              onPress={() => {
                setOpen(false);
                onPick('camera');
              }}
            >
              Take photo
            </Button>
            <Button
              variant="secondary"
              onPress={() => {
                setOpen(false);
                onPick('library');
              }}
            >
              Choose from library
            </Button>
          </View>
        </Sheet>
      ) : null}
    </>
  );
}
