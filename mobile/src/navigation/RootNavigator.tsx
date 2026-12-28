import {
  BottomTabBar,
  type BottomTabBarProps,
  createBottomTabNavigator,
} from '@react-navigation/bottom-tabs';
import {
  DarkTheme,
  DefaultTheme,
  NavigationContainer,
  useIsFocused,
  useNavigation,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import {
  CreditCard,
  House,
  PiggyBank,
  Repeat,
  type LucideIcon,
} from 'lucide-react-native';
import { useEffect } from 'react';
import { ActivityIndicator, AppState, StyleSheet, View } from 'react-native';
import { useMe, useSubscriptions } from '../api/queries';
import { AdBanner } from '../components/AdBanner';
import { AppText } from '../components/AppText';
import { Button } from '../components/Button';
import { errorMessage } from '../api/client';
import { CardsScreen } from '../features/cards/CardsScreen';
import { AccountScreen } from '../features/auth/AccountScreen';
import { ForgotScreen } from '../features/auth/ForgotScreen';
import { OnboardingScreen } from '../features/auth/OnboardingScreen';
import { ResetScreen } from '../features/auth/ResetScreen';
import { VerifyScreen } from '../features/auth/VerifyScreen';
import { WelcomeScreen } from '../features/auth/WelcomeScreen';
import { HomeScreen } from '../features/home/HomeScreen';
import { ImportScreen } from '../features/import/ImportScreen';
import { ReviewScreen } from '../features/import/ReviewScreen';
import { ProgressScreen } from '../features/progress/ProgressScreen';
import { AlertsScreen } from '../features/settings/AlertsScreen';
import { PaywallScreen } from '../features/settings/PaywallScreen';
import { SettingsScreen } from '../features/settings/SettingsScreen';
import { AddSubscriptionScreen } from '../features/subscriptions/AddSubscriptionScreen';
import { SubscriptionDetailScreen } from '../features/subscriptions/SubscriptionDetailScreen';
import { SubscriptionsScreen } from '../features/subscriptions/SubscriptionsScreen';
import {
  onReminderTap,
  syncReminders,
  takeTappedReminder,
} from '../lib/reminders';
import { askForRating, countDay } from '../lib/playStore';
import { useSession } from '../store/session';
import { useUi } from '../store/ui';
import { useTheme } from '../theme';
import { fonts } from '../theme/tokens';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type {
  AppStackParamList,
  AuthStackParamList,
  TabParamList,
} from './types';

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const AppStack = createNativeStackNavigator<AppStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();

type IconProps = { color: string; focused: boolean };

/** The current tab sits on a purple pill, so it does not depend on a colour change alone. */
function TabIcon({ icon: Icon, color, focused }: IconProps & { icon: LucideIcon }) {
  const { colors } = useTheme();
  return (
    <View
      style={[styles.pill, focused && { backgroundColor: colors.primary }]}
    >
      <Icon color={focused ? colors.onPrimary : color} size={22} />
    </View>
  );
}
const HomeIcon = (p: IconProps) => <TabIcon icon={House} {...p} />;
const SubscriptionsIcon = (p: IconProps) => <TabIcon icon={Repeat} {...p} />;
const CardsIcon = (p: IconProps) => <TabIcon icon={CreditCard} {...p} />;
const SavingsIcon = (p: IconProps) => <TabIcon icon={PiggyBank} {...p} />;

const renderTabBar = (props: BottomTabBarProps) => (
  <View>
    <AdBanner />
    <BottomTabBar {...props} />
  </View>
);

/** Keeps the phone's planned reminders in step with the list, whichever tab is open. */
function useReminders() {
  const navigation = useNavigation();
  const { data } = useSubscriptions();

  useEffect(() => {
    if (data) syncReminders(data.subscriptions, data.currency);
  }, [data]);

  useEffect(() => {
    const open = (id: string) => navigation.navigate('SubscriptionDetail', { id });
    const openTapped = () =>
      takeTappedReminder().then(id => {
        if (id) open(id);
      });
    openTapped();
    const stopTaps = onReminderTap(open);
    const appState = AppState.addEventListener('change', state => {
      if (state === 'active') openTapped();
    });
    return () => {
      stopTaps();
      appState.remove();
    };
  }, [navigation]);
}

const SETTLE_MS = 3000;
const rate = () => askForRating().catch(() => undefined);

/**
 * Asks for a rating at two moments: just after a cancellation was celebrated, and a few
 * seconds after opening the app with subscriptions in it. askForRating() keeps it rare.
 */
function useRating() {
  const focused = useIsFocused();
  const hasList = !!useSubscriptions().data?.subscriptions.length;

  useEffect(() => {
    const count = () => countDay().catch(() => undefined);
    count();
    const appState = AppState.addEventListener('change', state => {
      if (state === 'active') count();
    });
    const stopCelebrations = useUi.subscribe((now, before) => {
      if (before.celebration && !now.celebration) rate();
    });
    return () => {
      appState.remove();
      stopCelebrations();
    };
  }, []);

  useEffect(() => {
    if (!focused || !hasList) return;
    const timer = setTimeout(rate, SETTLE_MS);
    return () => clearTimeout(timer);
  }, [focused, hasList]);
}

function Tabs() {
  const { colors } = useTheme();
  useReminders();
  useRating();
  const insets = useSafeAreaInsets();
  return (
    <Tab.Navigator
      tabBar={renderTabBar}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.text,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: { fontFamily: fonts.semibold, fontSize: 11.5 },
        tabBarIconStyle: styles.tabIcon,
        tabBarStyle: {
          backgroundColor: colors.surface,
          opacity: 1,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          height: 66 + insets.bottom,
          paddingTop: 6,
          paddingBottom: insets.bottom,
        },
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{ tabBarIcon: HomeIcon }}
      />
      <Tab.Screen
        name="Subscriptions"
        component={SubscriptionsScreen}
        options={{ tabBarIcon: SubscriptionsIcon }}
      />
      <Tab.Screen
        name="Cards"
        component={CardsScreen}
        options={{ tabBarIcon: CardsIcon }}
      />
      <Tab.Screen
        name="Progress"
        component={ProgressScreen}
        options={{ tabBarIcon: SavingsIcon, title: 'Savings' }}
      />
    </Tab.Navigator>
  );
}

function SignedInStack() {
  const me = useMe();
  const { colors } = useTheme();
  const signOut = useSession(s => s.signOut);

  if (me.isLoading) return <Splash />;
  if (me.error || !me.data) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: colors.background,
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
          gap: 16,
        }}
      >
        <AppText variant="heading" align="center">
          Couldn’t reach CardSweep
        </AppText>
        <AppText variant="body" color="textMuted" align="center">
          {errorMessage(me.error)}
        </AppText>
        <Button label="Try again" onPress={() => me.refetch()} />
        <Button label="Sign out" variant="ghost" onPress={signOut} />
      </View>
    );
  }

  const modal = {
    presentation: 'modal' as const,
    animation: 'slide_from_bottom' as const,
  };
  return (
    <AppStack.Navigator
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      {!me.data.user.onboarded ? (
        <AppStack.Screen name="Onboarding" component={OnboardingScreen} />
      ) : (
        <>
          <AppStack.Screen name="Tabs" component={Tabs} />
          <AppStack.Screen
            name="SubscriptionDetail"
            component={SubscriptionDetailScreen}
          />
          <AppStack.Screen name="Settings" component={SettingsScreen} />
          <AppStack.Screen name="Alerts" component={AlertsScreen} />
          <AppStack.Screen
            name="Import"
            component={ImportScreen}
            options={modal}
          />
          <AppStack.Screen
            name="Review"
            component={ReviewScreen}
            options={modal}
          />
          <AppStack.Screen
            name="AddSubscription"
            component={AddSubscriptionScreen}
            options={modal}
          />
          <AppStack.Screen
            name="Paywall"
            component={PaywallScreen}
            options={modal}
          />
        </>
      )}
    </AppStack.Navigator>
  );
}

function SignedOutStack() {
  const { colors } = useTheme();
  return (
    <AuthStack.Navigator
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <AuthStack.Screen name="Welcome" component={WelcomeScreen} />
      <AuthStack.Screen name="SignUp" component={AccountScreen} />
      <AuthStack.Screen name="Verify" component={VerifyScreen} />
      <AuthStack.Screen name="SignIn" component={AccountScreen} />
      <AuthStack.Screen name="Forgot" component={ForgotScreen} />
      <AuthStack.Screen name="Reset" component={ResetScreen} />
    </AuthStack.Navigator>
  );
}

function Splash() {
  const { colors } = useTheme();
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.background,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <ActivityIndicator color={colors.primary} />
    </View>
  );
}

export function RootNavigator() {
  const { isDark, colors } = useTheme();
  const status = useSession(s => s.status);
  const base = isDark ? DarkTheme : DefaultTheme;

  return (
    <NavigationContainer
      theme={{
        ...base,
        colors: {
          ...base.colors,
          background: colors.background,
          card: colors.surface,
          text: colors.text,
          border: colors.border,
          primary: colors.primary,
        },
      }}
    >
      {status === 'loading' ? (
        <Splash />
      ) : status === 'signedIn' ? (
        <SignedInStack />
      ) : (
        <SignedOutStack />
      )}
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  tabIcon: { width: 60, height: 32 },
  pill: {
    width: 58,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
