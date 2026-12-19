import { brnMs, brnPx } from '@spartan-ng/brain/core/pure';
import { describe, expect, it } from 'vitest';
import type { BrnDrawerSwipeSource } from './brn-drawer-model';
import { type BrnDrawerTouchContext, brnInitialDrawerTouchState, nextBrnDrawerTouchState } from './brn-drawer-touch';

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
			{ type: 'press-swipe', source: finger, pointer: sample(100) },
			{ type: 'drive-swipe', source: finger, pointer: sample(130) },
			{ type: 'release-swipe', source: finger, pointer: sample(140) },
		]);
	});
});
