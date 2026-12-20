import { describe, expect, it } from 'vitest';
import { brnSelectAsksForPlacement, brnSelectPlacementClaim } from './brn-select-derived';
import {
	after,
	CONTEXT,
	describeCommands,
	type Event,
	listed,
	MEASURE,
	opened,
	single,
	SIZED,
	type State,
	step,
} from './brn-select-table-fixture.test';

const closed = listed(single('banana'));
const open = opened(single('banana'));
const opening: Event = { type: 'popup-opened' };
const measuring = (state: State, measure = MEASURE): State =>
	after(state, [{ type: 'popup-positioned' }, { type: 'alignment-measured', measure }]);
const RELEASE = 'release placement';

describe('who places the select popup: the select while it aligns, the popover once it does not', () => {
	it('asks for the placement of the next open when alignItemWithTrigger is on, whatever input opens it', () => {
		expect(brnSelectAsksForPlacement(CONTEXT)).toBe(true);
		expect(brnSelectAsksForPlacement({ ...CONTEXT, openInput: 'touch' })).toBe(true);
		expect(brnSelectAsksForPlacement({ ...CONTEXT, alignItemWithTrigger: false })).toBe(false);
		expect(brnSelectAsksForPlacement({ ...CONTEXT, filterable: true })).toBe(false);
	});

	it('keeps the placement it asked for while the alignment is pending, sized and placed', () => {
		expect(describeCommands(step(closed, opening).commands)).not.toContain(RELEASE);
		expect(describeCommands(step(open, { type: 'popup-positioned' }).commands)).not.toContain(RELEASE);
		expect(describeCommands(step(measuring(open), SIZED).commands)).not.toContain(RELEASE);
	});

	it('claims the placement for every open except one by touch, so the popover never places a touch open for it', () => {
		expect(brnSelectPlacementClaim(CONTEXT)).toBe('unless-opened-by-touch');
		expect(brnSelectPlacementClaim({ ...CONTEXT, openInput: 'touch' })).toBe('unless-opened-by-touch');
		expect(brnSelectPlacementClaim({ ...CONTEXT, alignItemWithTrigger: false })).toBe('never');
		expect(brnSelectPlacementClaim({ ...CONTEXT, filterable: true })).toBe('never');
	});

	it('has nothing to give back for a popup opened by touch, which it never claimed', () => {
		const touch = step(closed, opening, { openInput: 'touch' });
		expect(describeCommands(touch.commands).split(', ')).not.toContain(RELEASE);
		expect(touch.state.kind === 'open' && touch.state.alignment.kind).toBe('anchored');
	});

	it('aligns exactly when the popover says the behavior places the popup, whatever input opened it', () => {
		const alignmentOf = (context: Parameters<typeof step>[2]): string => {
			const state = step(closed, opening, context).state;
			return state.kind === 'open' ? state.alignment.kind : state.kind;
		};
		expect(alignmentOf({ popupPlacedBy: 'behavior' })).toBe('pending');
		expect(alignmentOf({ popupPlacedBy: 'engine' })).toBe('anchored');
		expect(alignmentOf({ openInput: 'touch', popupPlacedBy: 'behavior' })).toBe('pending');
		expect(alignmentOf({ openInput: null, popupPlacedBy: 'engine' })).toBe('anchored');
	});

	it('gives the placement back when the aligned frame is refused', () => {
		const refusing = measuring(open, { ...MEASURE, pinchZoomed: true });
		expect(describeCommands(step(refusing, SIZED).commands).split(', ')).toEqual([
			'clear alignment popup overflow=xy',
			RELEASE,
			'measure popup',
		]);
	});

	it('gives the placement back when the popup cannot be measured', () => {
		expect(describeCommands(step(open, { type: 'alignment-unmeasurable' }).commands).split(', ')).toContain(RELEASE);
	});

	it('releases nothing it never asked for: alignItemWithTrigger off, or a filterable select', () => {
		expect(describeCommands(step(closed, opening, { alignItemWithTrigger: false }).commands)).not.toContain(RELEASE);
		expect(describeCommands(step(closed, opening, { filterable: true }).commands)).not.toContain(RELEASE);
	});
});
