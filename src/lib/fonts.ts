import { loadAsync } from 'expo-font';
import { Urbanist_400Regular } from '@expo-google-fonts/urbanist/400Regular';
import { Urbanist_500Medium } from '@expo-google-fonts/urbanist/500Medium';
import { Urbanist_600SemiBold } from '@expo-google-fonts/urbanist/600SemiBold';
import { Urbanist_700Bold } from '@expo-google-fonts/urbanist/700Bold';
import { Urbanist_800ExtraBold } from '@expo-google-fonts/urbanist/800ExtraBold';

/**
 * The redesign's geometric face, by the names `global.css` maps to `font-urbanist-*` classes. React Native picks a
 * weight by family, so each weight is its own family: use the class, never `font-bold` beside it. Text drawn before
 * they load shows in the system font, behind the launch animation.
 */
const FONTS = {
  'Urbanist-Regular': Urbanist_400Regular,
  'Urbanist-Medium': Urbanist_500Medium,
  'Urbanist-SemiBold': Urbanist_600SemiBold,
  'Urbanist-Bold': Urbanist_700Bold,
  'Urbanist-ExtraBold': Urbanist_800ExtraBold,
};

/** The same faces by name, for native text (Compose's `fontFamily`, SwiftUI's `font({ family })`) */
export const FONT = {
  regular: 'Urbanist-Regular',
  medium: 'Urbanist-Medium',
  semibold: 'Urbanist-SemiBold',
  bold: 'Urbanist-Bold',
} as const;

export const loadFonts = () => loadAsync(FONTS).catch(() => undefined);
