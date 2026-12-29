import { useMemo } from 'react';
import type { NativeStackNavigationOptions } from 'expo-router';
import { FONT } from '@/lib/fonts';
import { useCurrentTheme } from './useCurrentTheme';

export const useNativeHeaderOptions = (): NativeStackNavigationOptions => {
  const theme = useCurrentTheme();
  const background = theme.screenBackground;

  return useMemo(
    () => ({
      headerStyle: { backgroundColor: background },
      headerTintColor: theme.foreground,
      headerTitleStyle: { color: theme.foreground, fontFamily: FONT.semibold },
      headerLargeTitleStyle: { fontFamily: FONT.bold },
      headerTitleAlign: 'center',
      headerShadowVisible: false,
      headerBackButtonDisplayMode: 'minimal',
      contentStyle: { backgroundColor: background },
    }),
    [background, theme.foreground],
  );
};
