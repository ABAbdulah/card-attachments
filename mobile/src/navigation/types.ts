import type { NavigatorScreenParams } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { ImportResult } from '../api/types';

export type AuthStackParamList = {
  Welcome: undefined;
  SignUp: { email?: string } | undefined;
  /** The password is only held in memory, until the emailed code is typed. */
  Verify: { email: string; password: string; devCode?: string };
  SignIn: { email?: string } | undefined;
  Forgot: { email?: string } | undefined;
  Reset: { email: string; devCode?: string };
};

export type TabParamList = {
  Home: undefined;
  Subscriptions: undefined;
  Cards: undefined;
  Progress: undefined;
};

export type AppStackParamList = {
  Onboarding: undefined;
  Tabs: NavigatorScreenParams<TabParamList>;
  Import: undefined;
  /** `scan` is set right after an import, so the result and the list share one screen. */
  Review:
    | { scan: Pick<ImportResult['statement'], 'charges'> & Pick<ImportResult, 'alerts'> }
    | undefined;
  AddSubscription:
    | { subscriptionId?: string; merchantSlug?: string }
    | undefined;
  /** `cancel` opens the cancel steps straight away. */
  SubscriptionDetail: { id: string; cancel?: boolean };
  Settings: undefined;
  Paywall: { reason?: string } | undefined;
  Alerts: undefined;
};

export type AuthScreenProps<T extends keyof AuthStackParamList> =
  NativeStackScreenProps<AuthStackParamList, T>;
export type AppScreenProps<T extends keyof AppStackParamList> =
  NativeStackScreenProps<AppStackParamList, T>;

declare global {
  namespace ReactNavigation {
    // Lets useNavigation() know every app route without casting.
    interface RootParamList extends AppStackParamList {}
  }
}
