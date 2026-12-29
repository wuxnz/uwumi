import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';
import { isTV } from '@/utils/tv';

interface TabBarShapeModule {
  round: (radius: number, color: string) => Promise<boolean>;
}

/** TabBarShapeModule.kt beside this file: Android phones (iOS's bar is already a rounded floating one). Missing from builds made before it */
const tabBarShape =
  Platform.OS === 'android' && !isTV ? requireOptionalNativeModule<TabBarShapeModule>('TabBarShapeModule') : null;

/**
 * Whether this binary can draw the rounded bar. Only then is the bar made transparent with the pages running behind
 * it; an older binary keeps a solid bar with the pages above it
 */
export const tabBarShaped = !!tabBarShape;

/** Draws the native tab bar's fill in `color` (hex) with rounded top corners; false while the bar isn't on screen */
export const roundTabBar = (radius: number, color: string) =>
  tabBarShape ? tabBarShape.round(radius, color).catch(() => false) : Promise.resolve(false);
