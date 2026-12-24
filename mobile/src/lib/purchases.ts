import { Platform } from 'react-native';
import Purchases, {
  PERIOD_UNIT,
  PURCHASES_ERROR_CODE,
  type PurchasesPackage,
} from 'react-native-purchases';
import { revenueCat } from '../../app.json';

export type { PurchasesPackage };
export type ProPlans = {
  yearly: PurchasesPackage | null;
  lifetime: PurchasesPackage | null;
};

let configured = false;

/** Ties purchases to our user id, so Pro follows the account to a new phone. */
async function identify(userId: string) {
  if (configured) {
    await Purchases.logIn(userId);
    return;
  }
  Purchases.configure({
    apiKey: revenueCat.androidPublicKey,
    appUserID: userId,
  });
  configured = true;
}

/** The plans on sale, with prices in the buyer's currency. Empty until they are set up in Google Play. */
export async function loadPlans(userId: string): Promise<ProPlans> {
  if (Platform.OS !== 'android') return { yearly: null, lifetime: null };
  await identify(userId);
  const { current } = await Purchases.getOfferings();
  return {
    yearly: current?.annual ?? null,
    lifetime: current?.lifetime ?? null,
  };
}

export function priceOf({ product }: PurchasesPackage): string {
  return (
    product.defaultOption?.fullPricePhase?.price.formatted ??
    product.priceString
  );
}

/** "7-day", or null when Google Play offers this buyer no free trial (for example, it was already used). */
export function trialOf({ product }: PurchasesPackage): string | null {
  const period = product.defaultOption?.freePhase?.billingPeriod;
  if (!period) return null;
  switch (period.unit) {
    case PERIOD_UNIT.DAY:
      return `${period.value}-day`;
    case PERIOD_UNIT.WEEK:
      return `${period.value * 7}-day`;
    case PERIOD_UNIT.MONTH:
      return `${period.value}-month`;
    default:
      return null;
  }
}

/** "pending": the buyer chose a slow payment method, and Pro starts once it clears. */
export async function buy(
  pack: PurchasesPackage,
): Promise<'bought' | 'cancelled' | 'pending'> {
  try {
    await Purchases.purchasePackage(pack);
    return 'bought';
  } catch (err) {
    const { code, userCancelled } = err as {
      code?: PURCHASES_ERROR_CODE;
      userCancelled?: boolean | null;
    };
    if (userCancelled) return 'cancelled';
    if (code === PURCHASES_ERROR_CODE.PAYMENT_PENDING_ERROR) return 'pending';
    throw err;
  }
}

/** Only call this when the user asks: the store may show a sign-in prompt. */
export const restore = () => Purchases.restorePurchases();

export const MANAGE_PURCHASES_URL =
  'https://play.google.com/store/account/subscriptions';
