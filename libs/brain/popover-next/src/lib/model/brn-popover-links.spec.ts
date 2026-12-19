import { type BrnPopoverLinksState, nextBrnPopoverLinks } from './brn-popover-links';

type Links = BrnPopoverLinksState<string, string>;

const APART: Links = { kind: 'apart', handle: 'own' };

describe('the links of a popover to its handle and relatives', () => {
	it('takes the given handle and its unlinks when linked', () => {
		const step = nextBrnPopoverLinks(APART, { type: 'linked', handle: 'given', unlinks: ['handle'] });
		expect(step).toEqual({
			state: { kind: 'linked', handle: 'given', unlinks: ['handle'] },
			commands: [],
			result: null,
		});
	});

	it('runs every unlink, last linked first, and keeps the handle when unlinked', () => {
		const linked: Links = { kind: 'linked', handle: 'given', unlinks: ['handle', 'parent'] };
		const step = nextBrnPopoverLinks(linked, { type: 'unlinked' });
		expect(step).toEqual({
			state: { kind: 'apart', handle: 'given' },
			commands: [
				{ type: 'unlink', unlink: 'parent' },
				{ type: 'unlink', unlink: 'handle' },
			],
			result: null,
		});
	});

	it('unlinks nothing when it was never linked', () => {
		expect(nextBrnPopoverLinks(APART, { type: 'unlinked' })).toEqual({ state: APART, commands: [], result: null });
	});

	it('adds the unlinks of a second link to the first', () => {
		const linked: Links = { kind: 'linked', handle: 'given', unlinks: ['handle'] };
		const step = nextBrnPopoverLinks(linked, { type: 'linked', handle: 'given', unlinks: ['parent'] });
		expect(step.state).toEqual({ kind: 'linked', handle: 'given', unlinks: ['handle', 'parent'] });
	});
});
