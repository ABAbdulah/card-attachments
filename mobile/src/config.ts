import { NativeModules, TurboModuleRegistry } from 'react-native';

/**
 * Development: the API runs on the same computer that serves the app's code
 * (Metro), on port 3010. Taking the host from the bundle URL makes one build
 * work everywhere:
 *  - emulator: 10.0.2.2
 *  - phone on USB: localhost (with `adb reverse tcp:3010 tcp:3010`)
 *  - phone on the same Wi-Fi: the computer's network address, e.g. 192.168.1.20
 */
function devApiUrl(): string {
  type SourceCode = {
    getConstants?: () => { scriptURL?: string };
    scriptURL?: string;
  };
  const sourceCode =
    (TurboModuleRegistry.get('SourceCode') as SourceCode | null) ??
    (NativeModules.SourceCode as SourceCode | undefined);
  const scriptURL =
    sourceCode?.getConstants?.().scriptURL ?? sourceCode?.scriptURL;
  const host = scriptURL?.match(/^https?:\/\/([^/:]+)/)?.[1];
  return `http://${host ?? 'localhost'}:3010`;
}

// TODO(P1-T6): replace with the Railway production URL once it is deployed.
const PROD_API_URL = 'https://api.example.invalid';

/**
 * Test-only (build with -PlanTest=true): a standalone release build looks for the API
 * on these addresses in order and uses the first that answers. Keep the list EMPTY in
 * anything you commit or upload to a store.
 *  1. 192.168.137.1 is always the laptop when it shares its Wi-Fi with the Windows
 *     Mobile Hotspot, so this works with no internet at all.
 *  2. The laptop's address on your normal Wi-Fi (check `ipconfig`; it can change).
 */
const LAN_TEST_API_URLS: string[] = ['http://192.168.137.1:3010', 'http://192.168.100.12:3010'];

const FIND_TIMEOUT_MS = 1500;

export const API_URL = __DEV__ ? devApiUrl() : (LAN_TEST_API_URLS[0] ?? PROD_API_URL);

let resolved: string | null = null;
let resolving: Promise<string> | null = null;

async function answers(base: string): Promise<boolean> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FIND_TIMEOUT_MS);
  try {
    const res = await fetch(`${base}/health`, { signal: controller.signal });
    return res.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

/** The API address to use right now. In test builds it finds the laptop automatically. */
export function resolveApiUrl(): Promise<string> {
  if (__DEV__) return Promise.resolve(devApiUrl());
  if (LAN_TEST_API_URLS.length === 0) return Promise.resolve(PROD_API_URL);
  if (resolved) return Promise.resolve(resolved);
  resolving ??= (async () => {
    for (const base of LAN_TEST_API_URLS) {
      if (await answers(base)) {
        resolved = base;
        return base;
      }
    }
    return LAN_TEST_API_URLS[0]!;
  })().finally(() => {
    resolving = null;
  });
  return resolving;
}

/** Call after a network failure so the next request searches again (for example after switching Wi-Fi). */
export function forgetApiUrl() {
  resolved = null;
}
