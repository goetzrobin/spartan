import { brnPx } from '@spartan-ng/brain/core/pure';
import { describe, expect, it } from 'vitest';
import { type BrnDrawerTouchContext, brnInitialDrawerTouchState, nextBrnDrawerTouchState } from './brn-drawer-touch';

const nested: BrnDrawerTouchContext = { swipeDirection: 'down', nestedOpen: true };
const down: BrnDrawerTouchContext = { ...nested, nestedOpen: false };
const point = { x: brnPx(100), y: brnPx(100) };
const target = { kind: 'tracked', pressesPopup: true, scroller: false, crossAxisTarget: false } as const;

describe('BrnDrawer touch arbitration', () => {
	it('leaves every touch to the browser while a nested drawer is open', () => {
		const idle = nextBrnDrawerTouchState(brnInitialDrawerTouchState(), { type: 'drawer-opened' }, down).state;
		const started = nextBrnDrawerTouchState(idle, { type: 'touch-started', point, target }, nested);
		const tracking = nextBrnDrawerTouchState(idle, { type: 'touch-started', point, target }, down).state;
		const moved = nextBrnDrawerTouchState(
			tracking,
			{
				type: 'touch-moved',
				point: { x: brnPx(100), y: brnPx(120) },
				fingers: 1,
				cancelable: true,
				selectsText: false,
				scroller: { kind: 'none' },
			},
			nested,
		);
		expect([started.state.kind, started.result.kind, moved.result.kind]).toEqual(['idle', 'none', 'leave']);
	});
});
