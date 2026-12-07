import {
	EXPLORER_LOG_LIMIT,
	type ExplorerState,
	type ExplorerTransition,
	explorerExpanded,
	explorerLogLabel,
	explorerOpenChange,
	explorerVisibleLog,
	initialExplorerState,
	nextExplorerState,
} from './explorer-state';

const OPEN: ExplorerTransition = {
	popover: 'popover-content',
	event: 'trigger-press',
	from: 'closed',
	to: 'open',
	outcome: { kind: 'granted', change: { open: true, reason: 'trigger-press' } },
};
const HOVER: ExplorerTransition = {
	popover: 'tooltip',
	event: 'pointer-enter',
	from: 'closed',
	to: 'closed',
	outcome: { kind: 'no-request' },
};

function loaded(src = '/test/popover-next/default?explorer=1', at = 1000): ExplorerState {
	return nextExplorerState(initialExplorerState(), { type: 'preview-loaded', src, at });
}

describe('nextExplorerState', () => {
	it('counts preview documents and becomes ready only for the document it is loading', () => {
		const first = loaded();
		expect(first.preview).toEqual({
			kind: 'loading',
			src: '/test/popover-next/default?explorer=1',
			load: 1,
			loadedAt: 1000,
		});

		expect(nextExplorerState(first, { type: 'preview-ready', src: '/test/other' })).toBe(first);
		const ready = nextExplorerState(first, { type: 'preview-ready', src: '/test/popover-next/default?explorer=1' });
		expect(ready.preview.kind).toBe('ready');

		const again = nextExplorerState(ready, {
			type: 'preview-loaded',
			src: '/test/popover-next/default?explorer=1',
			at: 5000,
		});
		expect(again.preview).toMatchObject({ kind: 'loading', load: 2, loadedAt: 5000 });
	});

	it('logs transitions with times since the document loaded, and a new document clears the log', () => {
		const ignored = nextExplorerState(initialExplorerState(), {
			type: 'transition-reported',
			transition: OPEN,
			at: 10,
		});
		expect(ignored.log).toEqual([]);

		let state = nextExplorerState(loaded(), { type: 'transition-reported', transition: OPEN, at: 1250 });
		state = nextExplorerState(state, { type: 'transition-reported', transition: HOVER, at: 1300 });
		expect(state.log.map((entry) => [entry.id, entry.at])).toEqual([
			[1, 250],
			[2, 300],
		]);

		expect(explorerVisibleLog(state).map((entry) => entry.id)).toEqual([1]);
		expect(explorerVisibleLog(nextExplorerState(state, { type: 'log-scope-selected', scope: 'all' }))).toHaveLength(2);

		const reloaded = nextExplorerState(state, { type: 'preview-loaded', src: '/test/x', at: 2000 });
		expect(reloaded.log).toEqual([]);
		expect(reloaded.nextLogId).toBe(3);
	});

	it(`keeps the last ${EXPLORER_LOG_LIMIT} entries`, () => {
		let state = loaded();
		for (let i = 0; i < EXPLORER_LOG_LIMIT + 3; i++) {
			state = nextExplorerState(state, { type: 'transition-reported', transition: OPEN, at: 1000 + i });
		}
		expect(state.log).toHaveLength(EXPLORER_LOG_LIMIT);
		expect(state.log[0].id).toBe(4);
	});

	it('opens one sheet at a time, and choosing a story closes the palette and the story list', () => {
		let state = nextExplorerState(initialExplorerState(), {
			type: 'sheet-open-changed',
			panel: 'navigation',
			open: true,
		});
		expect(state.sheet).toBe('navigation');
		expect(nextExplorerState(state, { type: 'sheet-open-changed', panel: 'inspector', open: false }).sheet).toBe(
			'navigation',
		);

		state = nextExplorerState(state, { type: 'palette-open-changed', open: true });
		state = nextExplorerState(state, { type: 'story-chosen' });
		expect(state.palette).toBe(false);
		expect(state.sheet).toBeNull();

		state = nextExplorerState(state, { type: 'sheet-open-changed', panel: 'inspector', open: true });
		expect(nextExplorerState(state, { type: 'story-chosen' }).sheet).toBe('inspector');
	});
});

describe('explorerExpanded', () => {
	it('opens the new overlays and the selected component, flips on toggle, and opens all while filtering', () => {
		const state = initialExplorerState();
		expect(explorerExpanded(state, 'popover-next', 'next', false)).toBe(true);
		expect(explorerExpanded(state, 'accordion', 'other', false)).toBe(false);
		expect(explorerExpanded(state, 'accordion', 'other', true)).toBe(true);

		const toggled = nextExplorerState(state, { type: 'component-toggled', component: 'popover-next' });
		expect(explorerExpanded(toggled, 'popover-next', 'next', false)).toBe(false);
		const back = nextExplorerState(toggled, { type: 'component-toggled', component: 'popover-next' });
		expect(back.toggled).toEqual([]);

		const filtering = nextExplorerState(toggled, { type: 'filter-changed', filter: 'pop' });
		expect(explorerExpanded(filtering, 'popover-next', 'next', false)).toBe(true);
	});
});

describe('explorerLogLabel', () => {
	it('names the change and its reason, or the event when nothing opened or closed', () => {
		expect(explorerLogLabel(OPEN)).toBe('open · trigger-press');
		expect(
			explorerLogLabel({ ...OPEN, outcome: { kind: 'granted', change: { open: false, reason: 'escape-key' } } }),
		).toBe('close · escape-key');
		expect(explorerLogLabel(HOVER)).toBe('pointer-enter');
		const refused: ExplorerTransition = {
			...OPEN,
			to: 'closed',
			outcome: { kind: 'refused', requested: { open: true, reason: 'trigger-press' }, fallback: 'unchanged' },
		};
		expect(explorerLogLabel(refused)).toBe('refused open · trigger-press');
		expect(explorerOpenChange(refused)).toBeNull();
	});
});

describe('explorerOpenChange', () => {
	it('reads an open or a close from the state kinds when nothing requested it, with the event as the reason', () => {
		const byInput: ExplorerTransition = {
			popover: 'dialog',
			event: 'open-input',
			from: 'closed',
			to: 'open',
			outcome: { kind: 'no-request' },
		};
		expect(explorerOpenChange(byInput)).toEqual({ open: true, reason: 'open-input' });
		expect(explorerOpenChange({ ...byInput, from: 'open', to: 'closing' })).toEqual({
			open: false,
			reason: 'open-input',
		});
		expect(explorerOpenChange({ ...byInput, from: 'closing', to: 'closed' })).toBeNull();
		expect(explorerOpenChange(OPEN)).toEqual({ open: true, reason: 'trigger-press' });
		expect(explorerLogLabel(byInput)).toBe('open · open-input');
	});
});
