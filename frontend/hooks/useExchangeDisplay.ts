import { useEffect } from 'react';
import * as Brightness from 'expo-brightness';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { Platform } from 'react-native';

let brightnessWork = Promise.resolve();
let nextTag = 0;

export function useExchangeDisplay(enabled: boolean) {
  useEffect(() => {
    if (!enabled || Platform.OS === 'web') return;
    const tag = `exchange-qr-${++nextTag}`;
    let current = true;
    let previous: number | undefined;
    let usedSystemBrightness = false;
    void activateKeepAwakeAsync(tag).then(() => {
      if (!current) return deactivateKeepAwake(tag);
    }).catch(() => {});

    brightnessWork = brightnessWork.then(async () => {
      if (!current) return;
      usedSystemBrightness = Platform.OS === 'android' && await Brightness.isUsingSystemBrightnessAsync();
      const original = await Brightness.getBrightnessAsync();
      if (!current) return;
      previous = original;
      await Brightness.setBrightnessAsync(1);
    }).catch(() => {});

    return () => {
      current = false;
      void deactivateKeepAwake(tag).catch(() => {});
      brightnessWork = brightnessWork.then(async () => {
        if (previous === undefined) return;
        if (usedSystemBrightness) await Brightness.restoreSystemBrightnessAsync();
        else await Brightness.setBrightnessAsync(previous);
      }).catch(() => {});
    };
  }, [enabled]);
}
