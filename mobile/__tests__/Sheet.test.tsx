import { Modal, Text } from 'react-native';
import renderer, { act, type ReactTestRenderer } from 'react-test-renderer';
import { Sheet } from '../src/components/Sheet';

// The first render loads much of React Native, which can pass 5 s on a cold cache.
jest.setTimeout(30_000);

/** Slides in progress. A test ends one by calling finish. */
const mockSlides: { to: number; finish: () => void }[] = [];

jest.mock('react-native-reanimated', () => {
  const { useRef } = require('react');
  const { View } = require('react-native');
  return {
    __esModule: true,
    default: { View },
    Easing: { out: () => 0, in: () => 0, cubic: 0 },
    useSharedValue: (value: number) => useRef({ value }).current,
    useAnimatedStyle: () => ({}),
    withTiming: (to: number, _config: object, done?: (ok: boolean) => void) => {
      mockSlides.push({ to, finish: () => done?.(true) });
      return to;
    },
  };
});
jest.mock('react-native-worklets', () => ({
  scheduleOnRN: (fn: () => void) => fn(),
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

/** Mirrors the cancel sheet: the caller clears its data in the same update that closes it. */
const sheet = (name: string | null) => (
  <Sheet
    visible={name !== null}
    onClose={() => {}}
    title={name ? `Cancel ${name}?` : undefined}
  >
    {name ? <Text>{name} body</Text> : null}
  </Sheet>
);

const isOpen = (tree: ReactTestRenderer) =>
  tree.root.findByType(Modal).props.visible;
const texts = (tree: ReactTestRenderer) =>
  tree.root.findAllByType(Text).map(t => [t.props.children].flat().join(''));
/** The panel is the innermost view with onLayout; on iOS the keyboard wrapper has one too. */
const layout = (tree: ReactTestRenderer) =>
  tree.root
    .findAll(n => typeof n.props.onLayout === 'function')
    .slice(-1)[0]
    .props.onLayout({ nativeEvent: { layout: { height: 400 } } });

async function open(name: string) {
  let tree!: ReactTestRenderer;
  await act(async () => {
    tree = renderer.create(sheet(name));
  });
  await act(async () => layout(tree));
  return tree;
}

beforeEach(() => {
  mockSlides.length = 0;
});

it('slides up once, even if the panel is laid out again', async () => {
  const tree = await open('Claude');
  await act(async () => layout(tree));
  expect(mockSlides.map(s => s.to)).toEqual([1]);
});

it('keeps its content on screen until the closing slide ends', async () => {
  const tree = await open('Claude');
  await act(async () => tree.update(sheet(null)));
  expect(mockSlides.map(s => s.to)).toEqual([1, 0]);
  expect(isOpen(tree)).toBe(true);
  expect(texts(tree)).toEqual(['Cancel Claude?', 'Claude body']);

  await act(async () => mockSlides[1].finish());
  expect(isOpen(tree)).toBe(false);
});

it('stays open when reopened during the closing slide', async () => {
  const tree = await open('Claude');
  await act(async () => tree.update(sheet(null)));
  await act(async () => tree.update(sheet('Vercel')));
  await act(async () => mockSlides[1].finish());
  expect(mockSlides.map(s => s.to)).toEqual([1, 0, 1]);
  expect(isOpen(tree)).toBe(true);
  expect(texts(tree)).toEqual(['Cancel Vercel?', 'Vercel body']);
});
