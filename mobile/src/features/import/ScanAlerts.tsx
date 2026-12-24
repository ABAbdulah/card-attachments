import {
  CircleAlert,
  CircleCheck,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react-native';
import { View } from 'react-native';
import type { AppAlert, ImportResult } from '../../api/types';
import { AppText } from '../../components/AppText';
import { Notice } from '../../components/List';
import { ProLock } from '../../components/ProLock';
import { readable } from '../../lib/format';
import { useTheme } from '../../theme';

export const ALERT_LOOK: Record<
  AppAlert['type'],
  { icon: LucideIcon; tone: 'danger' | 'reward' | 'success' }
> = {
  STILL_CHARGING: { icon: CircleAlert, tone: 'danger' },
  PRICE_INCREASE: { icon: TrendingUp, tone: 'reward' },
  VERIFIED_CANCEL: { icon: CircleCheck, tone: 'success' },
};

/** What this statement says about subscriptions already on the list. */
export function ScanAlerts({ alerts }: { alerts: ImportResult['alerts'] }) {
  const { spacing } = useTheme();
  if (!alerts.length) return null;
  return (
    <View style={{ gap: spacing.md }}>
      {alerts.map((a, i) => {
        if (a.locked) return <ProLock key={i} title={a.title} body={readable(a.body)} />;
        const { icon, tone } = ALERT_LOOK[a.type as AppAlert['type']];
        return (
          <Notice key={i} icon={icon} iconTone={tone}>
            <AppText variant="bodyStrong">{a.title}</AppText>
            <AppText variant="caption" color="textMuted">
              {readable(a.body)}
            </AppText>
          </Notice>
        );
      })}
    </View>
  );
}
