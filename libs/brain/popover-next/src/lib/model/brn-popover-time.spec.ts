import { type BrnTimeStart, type BrnTimeSurface, type BrnTimeWaitKind, brnTimeStart } from './brn-popover-time';

const BROWSER: BrnTimeSurface = { frames: true, animations: true };
const SERVER: BrnTimeSurface = { frames: false, animations: false };

const table: Record<BrnTimeWaitKind, { readonly browser: BrnTimeStart; readonly server: BrnTimeStart }> = {
	'after-frame': { browser: 'wait', server: 'refuse' },
	'after-delay': { browser: 'wait', server: 'wait' },
	'after-animations': { browser: 'wait', server: 'end-unanimated' },
};

describe('brnTimeStart', () => {
	it.each(Object.keys(table) as BrnTimeWaitKind[])(
		'%s: waits in a browser, and follows the listed rule off it',
		(kind) => {
			expect({ browser: brnTimeStart(kind, BROWSER), server: brnTimeStart(kind, SERVER) }).toEqual(table[kind]);
		},
	);

	it('refuses a frame wait where no frame is ever painted, whatever the animation support', () => {
		expect(brnTimeStart('after-frame', { frames: false, animations: true })).toBe('refuse');
		expect(brnTimeStart('after-animations', { frames: false, animations: true })).toBe('wait');
		expect(brnTimeStart('after-animations', { frames: true, animations: false })).toBe('end-unanimated');
	});
});
