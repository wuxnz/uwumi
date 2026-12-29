import { Platform, type ImageSourcePropType } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { tabBarShaped } from '@/modules/tab-bar-shape/tabBarShape';

/**
 * What the phone's native tab bar takes above the bottom safe area: Material's 80 dp navigation bar, or iOS's floating
 * bar with its margin. It takes every touch over its area, so toasts sit above it.
 */
export const TAB_BAR_HEIGHT = Platform.select({ ios: 54, default: 80 });

/**
 * The room a tab's scrolling content leaves at its end: the bar's height while the pages run behind the rounded bar
 * (Android phones with the tab bar module), else a little, as the bar then sits below the page
 */
export const useTabBarSpace = () => {
  const { bottom } = useSafeAreaInsets();
  return tabBarShaped ? TAB_BAR_HEIGHT + bottom + 16 : 32;
};

/** The home tabs, for the phone tab bar and the TV rail */
export const TABS: {
  name: string;
  href: '/' | '/manga' | '/movies' | '/more';
  label: string;
  icon: ImageSourcePropType;
  /**
   * Phones: the redesign's line icons, Ionicons' outline that fills in on the open tab; none for the first tab, which
   * shows the app's mark as the concept's bar does
   */
  phoneIcon?: { outline: string; filled: string };
  testID: string;
}[] = [
  { name: 'index', href: '/', label: 'Anime', icon: require('../../../assets/images/anime.png'), testID: 'tab-anime' },
  {
    name: 'manga',
    href: '/manga',
    label: 'Manga',
    icon: require('../../../assets/images/manga.png'),
    phoneIcon: { outline: 'book-outline', filled: 'book' },
    testID: 'tab-manga',
  },
  {
    name: 'movies',
    href: '/movies',
    label: 'Movies',
    icon: require('../../../assets/images/movies.png'),
    phoneIcon: { outline: 'film-outline', filled: 'film' },
    testID: 'tab-movies',
  },
  {
    name: 'more',
    href: '/more',
    label: 'More',
    icon: require('../../../assets/images/more.png'),
    // More opens with the library's profile, so the concept's person
    phoneIcon: { outline: 'person-outline', filled: 'person' },
    testID: 'tab-more',
  },
];

/** Phones: the first tab's icon, the app's mark (the notification icon's white face) */
export const BRAND_TAB_ICON: ImageSourcePropType = require('../../../assets/images/notification.png');
