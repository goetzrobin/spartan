import { brnPx } from '@spartan-ng/brain/core/pure';
import { describe, expect, it } from 'vitest';
import {
	BRN_TOAST_NO_POSITIONER_PROPS,
	brnToastAnchored,
	brnToastAnchoring,
	brnToastFloatSettings,
	type BrnToastPositionerProps,
} from './brn-toast-anchoring';
import { brnToastPositionerAlign, brnToastPositionerSide } from './brn-toast-positioner';
import { anchoring, placement, props, runPositioner, SETTINGS } from './brn-toast-positioner-fixture.test';

function withProps(changes: Partial<BrnToastPositionerProps>): BrnToastPositionerProps {
	return { ...BRN_TOAST_NO_POSITIONER_PROPS, ...changes };
}

describe('BrnToast anchoring', () => {
	it('applies the Base UI toast defaults when nothing is set', () => {
		expect(brnToastFloatSettings(BRN_TOAST_NO_POSITIONER_PROPS, null)).toEqual(SETTINGS);
	});

	it('takes the props carried on the toast where the positioner sets none', () => {
		const carried = withProps({ side: 'bottom', align: 'end', sideOffset: 8, collisionPadding: brnPx(12) });
		expect(brnToastFloatSettings(BRN_TOAST_NO_POSITIONER_PROPS, carried)).toEqual({
			...SETTINGS,
			side: 'bottom',
			align: 'end',
			sideOffset: 8,
			collisionPadding: brnPx(12),
		});
	});

	it('lets the positioner props win over the ones carried on the toast', () => {
		const own = withProps({ side: 'left', arrowPadding: brnPx(2) });
		const carried = withProps({ side: 'bottom', align: 'end', arrowPadding: brnPx(9) });
		expect(brnToastFloatSettings(own, carried)).toEqual({
			...SETTINGS,
			side: 'left',
			align: 'end',
			arrowPadding: brnPx(2),
		});
	});

	it('has no anchoring without an anchor, or with a null one', () => {
		expect(brnToastAnchoring(BRN_TOAST_NO_POSITIONER_PROPS, null)).toBeNull();
		expect(brnToastAnchoring(withProps({ anchor: { kind: 'set', anchor: null } }), null)).toBeNull();
	});

	it('lets a null positioner anchor override an anchor carried on the toast', () => {
		const carried = withProps({ anchor: { kind: 'set', anchor: { getBoundingClientRect: () => new DOMRect() } } });
		expect(brnToastAnchoring(withProps({ anchor: { kind: 'set', anchor: null } }), carried)).toBeNull();
		expect(brnToastAnchoring(BRN_TOAST_NO_POSITIONER_PROPS, carried)?.anchor).toBe(
			carried.anchor.kind === 'set' ? carried.anchor.anchor : 'missing',
		);
	});

	it('follows the anchor unless tracking is disabled', () => {
		const anchor = { getBoundingClientRect: () => new DOMRect() };
		const carried = withProps({ anchor: { kind: 'set', anchor } });
		expect(brnToastAnchoring(BRN_TOAST_NO_POSITIONER_PROPS, carried)?.tracking).toBe(true);
		expect(brnToastAnchoring(withProps({ disableAnchorTracking: true }), carried)?.tracking).toBe(false);
	});

	it('counts a toast as anchored once its anchor is set, even to null, as Base UI does', () => {
		expect(brnToastAnchored(null)).toBe(false);
		expect(brnToastAnchored(BRN_TOAST_NO_POSITIONER_PROPS)).toBe(false);
		expect(brnToastAnchored(withProps({ anchor: { kind: 'set', anchor: null } }))).toBe(true);
	});

	it('reports the requested side and align until the anchor is placed', () => {
		const requested = runPositioner([
			props(anchoring('a', { side: 'inline-start', align: 'end' })),
			{ type: 'rendered' },
		]);
		expect([brnToastPositionerSide(requested.state), brnToastPositionerAlign(requested.state)]).toEqual([
			'inline-start',
			'end',
		]);
		const placed = runPositioner([
			props(anchoring('a', { side: 'top' })),
			{ type: 'rendered' },
			{ type: 'placed', token: 1, placement: placement('bottom', 'start') },
		]);
		expect([brnToastPositionerSide(placed.state), brnToastPositionerAlign(placed.state)]).toEqual(['bottom', 'start']);
	});

	it('falls back to the requested side once the anchor is removed', () => {
		const step = runPositioner([
			props(anchoring('a', { side: 'left' })),
			{ type: 'rendered' },
			{ type: 'placed', token: 1, placement: placement('right') },
			{ type: 'props-changed', anchoring: null, settings: { ...SETTINGS, side: 'left' } },
		]);
		expect(brnToastPositionerSide(step.state)).toBe('left');
		expect(step.commands.map((command) => command.type)).toEqual(['start-follow', 'stop-follow']);
	});
});
