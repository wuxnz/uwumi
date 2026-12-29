import { NativeTabs } from 'expo-router/native-tabs';
import React, { useEffect, useState } from 'react';
import { useCurrentTheme } from '@/hooks/useCurrentTheme';
import { hexToRGB } from '@/utils/format';
import { isTV } from '@/utils/tv';
import { TVTabs } from '@/components/navigation/TVTabs';
import Ionicons from '@expo/vector-icons/Ionicons';
import { BRAND_TAB_ICON, TABS } from '@/components/navigation/homeTabs';
import { useMoreBadges } from '@/features/more/components/More';
import { roundTabBar, tabBarShaped } from '@/modules/tab-bar-shape/tabBarShape';

// The redesign's bar: graphite, its top corners rounded with the page showing past them
const BAR_RADIUS = 24;
const ROUND_RETRY_MS = 400;

export const unstable_settings = {
  anchor: 'index',
};

export default function TabLayout() {
  const currentTheme = useCurrentTheme();
  const moreBadges = useMoreBadges();
  const more = Object.values(moreBadges).reduce((sum, count) => sum + count, 0);

  const barColor = currentTheme.surface;
  // The module couldn't find the bar (a release build that renamed Material's classes): a solid bar, not an invisible one
  const [unrounded, setUnrounded] = useState(false);
  // The rounded fill goes in once the bar is drawn, again a moment later in case it wasn't attached yet, and takes a
  // new theme's colour
  useEffect(() => {
    if (isTV) return;
    void roundTabBar(BAR_RADIUS, barColor);
    const retry = setTimeout(
      () => void roundTabBar(BAR_RADIUS, barColor).then((rounded) => setUnrounded(!rounded)),
      ROUND_RETRY_MS,
    );
    return () => clearTimeout(retry);
  }, [barColor]);

  // TV's rail has Settings of its own, so its count goes there rather than on More
  if (isTV) return <TVTabs badges={{ more: more - moreBadges.settings }} settingsBadge={moreBadges.settings} />;
  const badges: Partial<Record<string, number>> = { more };

  return (
    // The redesign's bar: icons only, the open tab's in the text colour and the rest dimmed, with no pill behind it.
    // The labels stay for screen readers
    <NativeTabs
      backBehavior="initialRoute"
      // With the rounded fill, the bar itself is see-through and the pages run behind it (they pad for it themselves)
      backgroundColor={tabBarShaped && !unrounded ? 'transparent' : barColor}
      disableIndicator
      rippleColor={hexToRGB(currentTheme.foreground, 0.12)}
      iconColor={{ default: hexToRGB(currentTheme.foreground, 0.38), selected: currentTheme.foreground }}
      badgeBackgroundColor={currentTheme.danger}
      badgeTextColor={currentTheme.dangerForeground}
      labelVisibilityMode="unlabeled">
      {TABS.map(({ name, label, phoneIcon, testID }) => (
        <NativeTabs.Trigger key={name} name={name} testID={testID} disableAutomaticContentInsets={tabBarShaped}>
          <NativeTabs.Trigger.Label>{label}</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon
            src={
              phoneIcon
                ? {
                    default: (
                      <NativeTabs.Trigger.VectorIcon
                        family={Ionicons}
                        name={phoneIcon.outline as keyof typeof Ionicons.glyphMap}
                      />
                    ),
                    selected: (
                      <NativeTabs.Trigger.VectorIcon
                        family={Ionicons}
                        name={phoneIcon.filled as keyof typeof Ionicons.glyphMap}
                      />
                    ),
                  }
                : BRAND_TAB_ICON
            }
          />
          {/* Android draws a badge without text as a dot unless it's hidden, and doesn't hide one with text: a zero
              needs both */}
          <NativeTabs.Trigger.Badge hidden={!badges[name]}>
            {badges[name] ? String(badges[name]) : undefined}
          </NativeTabs.Trigger.Badge>
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}
