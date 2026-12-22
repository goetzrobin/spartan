import { brnMs, brnPx } from '@spartan-ng/brain/core/pure';
import { describe, expect, it } from 'vitest';
import type { BrnDrawerSwipeSource } from './brn-drawer-model';
import { brnInitialDrawerTouchState, nextBrnDrawerTouchState } from './brn-drawer-touch';
import type { BrnDrawerTouchContext } from './brn-drawer-touch-model';

const disabled: BrnDrawerTouchContext = { swipeDirection: 'down', swipeEnabled: false };
const down: BrnDrawerTouchContext = { ...disabled, swipeEnabled: true };
const finger: BrnDrawerSwipeSource = { kind: 'touch', touchId: 1 };
const target = { kind: 'tracked', pressesPopup: true, scroller: false, crossAxisTarget: false } as const;

function sample(y: number) {
	return { clientX: brnPx(100), clientY: brnPx(y), time: brnMs(y) };
}

describe('BrnDrawer touch arbitration', () => {
	it('leaves every touch to the browser while the swipe is disabled, as with a nested drawer open', () => {
		const idle = brnInitialDrawerTouchState();
		const touch = { type: 'touch-started', source: finger, sample: sample(100), target } as const;
		const started = nextBrnDrawerTouchState(idle, touch, disabled);
		const tracking = nextBrnDrawerTouchState(idle, touch, down).state;
		const moved = nextBrnDrawerTouchState(
			tracking,
			{
				type: 'touch-moved',
				source: finger,
				sample: sample(120),
				fingers: 1,
				pressesPopup: true,
				cancelable: true,
				selectsText: false,
				scroller: { kind: 'none' },
			},
			disabled,
		);
		expect([started.state.kind, started.commands, started.result.kind, moved.commands, moved.result.kind]).toEqual([
			'idle',
			[],
			'none',
			[],
			'leave',
		]);
	});

	it('hands the touch samples to the drawer as press, drive and release commands', () => {
		const touch = { type: 'touch-started', source: finger, sample: sample(100), target } as const;
		const started = nextBrnDrawerTouchState(brnInitialDrawerTouchState(), touch, down);
		const moved = nextBrnDrawerTouchState(
			started.state,
			{
				type: 'touch-moved',
				source: finger,
				sample: sample(130),
				fingers: 1,
				pressesPopup: true,
				cancelable: true,
				selectsText: false,
				scroller: { kind: 'none' },
			},
			down,
		);
		const ended = nextBrnDrawerTouchState(
			moved.state,
			{ type: 'touch-ended', source: finger, sample: sample(140) },
			down,
		);
		expect([...started.commands, ...moved.commands, ...ended.commands]).toEqual([
			{ type: 'press-swipe', baseline: 'first-move', source: finger, pointer: sample(100) },
			{ type: 'drive-swipe', source: finger, pointer: sample(130) },
			{ type: 'release-swipe', cause: 'tracked-touch-ended', source: finger, pointer: sample(140) },
		]);
	});

	it('ends the tracked touch before it tracks a touch that starts while one is still tracked', () => {
		const second: BrnDrawerSwipeSource = { kind: 'touch', touchId: 2 };
		const first = { type: 'touch-started', source: finger, sample: sample(100), target } as const;
		const tracking = nextBrnDrawerTouchState(brnInitialDrawerTouchState(), first, down).state;
		const restarted = nextBrnDrawerTouchState(
			tracking,
			{ type: 'touch-started', source: second, sample: sample(150), target },
			down,
		);
		expect(restarted.commands).toEqual([
			{ type: 'cancel-swipe', source: finger },
			{ type: 'press-swipe', baseline: 'first-move', source: second, pointer: sample(150) },
		]);
	});

	it('ends the tracked touch at its last position when another touch ends, as Base UI ends on any touchend', () => {
		const other: BrnDrawerSwipeSource = { kind: 'touch', touchId: 2 };
		const touch = { type: 'touch-started', source: finger, sample: sample(100), target } as const;
		const started = nextBrnDrawerTouchState(brnInitialDrawerTouchState(), touch, down);
		const moved = nextBrnDrawerTouchState(
			started.state,
			{
				type: 'touch-moved',
				source: finger,
				sample: sample(130),
				fingers: 1,
				pressesPopup: true,
				cancelable: true,
				selectsText: false,
				scroller: { kind: 'none' },
			},
			down,
		);
		const ended = nextBrnDrawerTouchState(
			moved.state,
			{ type: 'touch-ended', source: other, sample: { clientX: brnPx(300), clientY: brnPx(400), time: brnMs(150) } },
			down,
		);
		expect([ended.state.kind, ended.commands]).toEqual([
			'idle',
			[
				{
					type: 'release-swipe',
					cause: 'other-touch-ended',
					source: finger,
					pointer: { clientX: brnPx(100), clientY: brnPx(130), time: brnMs(150) },
				},
			],
		]);
	});

	it('releases the tracked touch from its last point when another touch is cancelled, as Base UI ends the swipe on touchcancel', () => {
		const other: BrnDrawerSwipeSource = { kind: 'touch', touchId: 2 };
		const touch = { type: 'touch-started', source: finger, sample: sample(100), target } as const;
		const tracking = nextBrnDrawerTouchState(brnInitialDrawerTouchState(), touch, down).state;
		const cancelled = nextBrnDrawerTouchState(
			tracking,
			{ type: 'touch-cancelled', source: other, sample: { ...sample(400), time: brnMs(150) } },
			down,
		);
		expect(cancelled.commands).toEqual([
			{
				type: 'release-swipe',
				cause: 'touch-cancelled',
				source: finger,
				pointer: { clientX: brnPx(100), clientY: brnPx(100), time: brnMs(150) },
			},
		]);
	});

	it('presses the drawer at the touch origin and the yielding move time once a scroller yields, as Base UI starts the swipe there', () => {
		const onScroller = { ...target, scroller: true } as const;
		const touch = { type: 'touch-started', source: finger, sample: sample(100), target: onScroller } as const;
		const started = nextBrnDrawerTouchState(brnInitialDrawerTouchState(), touch, down);
		const atEdge = { kind: 'overflowing', atSwipeEdge: true } as const;
		const move = { fingers: 1, pressesPopup: true, cancelable: true, selectsText: false, scroller: atEdge } as const;
		const yielded = nextBrnDrawerTouchState(
			started.state,
			{ type: 'touch-moved', source: finger, sample: { ...sample(125), time: brnMs(300) }, ...move },
			down,
		);
		expect([started.commands, yielded.commands]).toEqual([
			[],
			[
				{
					type: 'press-swipe',
					baseline: 'press',
					source: finger,
					pointer: { clientX: brnPx(100), clientY: brnPx(100), time: brnMs(300) },
				},
				{ type: 'drive-swipe', source: finger, pointer: { ...sample(125), time: brnMs(300) } },
			],
		]);
	});
});
