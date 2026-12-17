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
	it('opens a revealed component, flips on toggle, and opens all while filtering', () => {
		const state = initialExplorerState();
		expect(explorerExpanded(state, 'popover-next')).toBe(false);

		const revealed = nextExplorerState(state, { type: 'component-revealed', component: 'popover-next' });
		expect(explorerExpanded(revealed, 'popover-next')).toBe(true);
		expect(nextExplorerState(revealed, { type: 'component-revealed', component: 'popover-next' })).toBe(revealed);

		const closed = nextExplorerState(revealed, { type: 'component-toggled', component: 'popover-next' });
		expect(explorerExpanded(closed, 'popover-next')).toBe(false);
		expect(closed.expanded).toEqual([]);

		const filtering = nextExplorerState(state, { type: 'filter-changed', filter: 'pop' });
		expect(explorerExpanded(filtering, 'accordion')).toBe(true);
	});

	it('keeps every other group as the user left it when the selection moves to another component', () => {
		let state = nextExplorerState(initialExplorerState(), {
			type: 'component-revealed',
			component: 'alert-dialog-next',
		});
		state = nextExplorerState(state, { type: 'component-toggled', component: 'alert-dialog-next' });
		state = nextExplorerState(state, { type: 'component-toggled', component: 'accordion-next' });
		state = nextExplorerState(state, { type: 'component-revealed', component: 'accordion-next' });

		expect(explorerExpanded(state, 'accordion-next')).toBe(true);
		expect(explorerExpanded(state, 'alert-dialog-next')).toBe(false);
	});
});

describe('explorerExpanded while filtering', () => {
	const browsing = nextExplorerState(initialExplorerState(), { type: 'component-toggled', component: 'dialog-next' });
	const filtering = nextExplorerState(browsing, { type: 'filter-changed', filter: 'acc' });

	it('opens every match, and a toggle closes and reopens one', () => {
		expect(explorerExpanded(filtering, 'accordion-next')).toBe(true);
		const closed = nextExplorerState(filtering, { type: 'component-toggled', component: 'accordion-next' });
		expect(explorerExpanded(closed, 'accordion-next')).toBe(false);
		const reopened = nextExplorerState(closed, { type: 'component-toggled', component: 'accordion-next' });
		expect(explorerExpanded(reopened, 'accordion-next')).toBe(true);
	});

	it('keeps a toggle while the filter text changes', () => {
		let state = nextExplorerState(filtering, { type: 'component-toggled', component: 'accordion-next' });
		state = nextExplorerState(state, { type: 'filter-changed', filter: 'ac' });
		expect(explorerExpanded(state, 'accordion-next')).toBe(false);
	});

	it('leaves the groups opened before the filter as they were, and forgets its toggles once cleared', () => {
		let state = nextExplorerState(filtering, { type: 'component-toggled', component: 'dialog-next' });
		state = nextExplorerState(state, { type: 'component-toggled', component: 'accordion-next' });
		state = nextExplorerState(state, { type: 'filter-changed', filter: '  ' });
		expect(explorerExpanded(state, 'dialog-next')).toBe(true);
		expect(explorerExpanded(state, 'accordion-next')).toBe(false);

		state = nextExplorerState(state, { type: 'filter-changed', filter: 'acc' });
		expect(explorerExpanded(state, 'accordion-next')).toBe(true);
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
