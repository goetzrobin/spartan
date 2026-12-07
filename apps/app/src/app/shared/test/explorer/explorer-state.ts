/**
 * The test explorer's state and the one function that changes it. Everything the explorer shows
 * beyond the URL (which story is selected, with which args) lives here, and every change is an
 * event: the user's choices, and what the iframe bridge observed in the preview.
 *
 * Pure: no Angular, no DOM. Times arrive in the events.
 */

const EXPLORER_TABS = ['preview', 'notes', 'traces'] as const;
export type ExplorerTab = (typeof EXPLORER_TABS)[number];

export function isExplorerTab(value: string): value is ExplorerTab {
	return (EXPLORER_TABS as readonly string[]).includes(value);
}
export type ExplorerViewport = 'mobile' | 'tablet' | 'desktop' | 'full';
export type ExplorerPreviewTheme = 'app' | 'light' | 'dark';
export type ExplorerDirection = 'ltr' | 'rtl';
export type ExplorerLogScope = 'changes' | 'all';
export type ExplorerTraceFilter = 'all' | 'open' | 'done';
export type ExplorerPanel = 'navigation' | 'inspector';

export const EXPLORER_VIEWPORT_WIDTHS: Readonly<Record<ExplorerViewport, number | null>> = {
	mobile: 375,
	tablet: 768,
	desktop: 1280,
	full: null,
};

/** One transition a popover in the preview reported, as `provideExplorerReporter` forwards it. */
export interface ExplorerTransition {
	readonly popover: string;
	readonly event: string;
	readonly from: string;
	readonly to: string;
	/** The change the event asked for, which a listener may have refused. */
	readonly requested: ExplorerChange | null;
	/** The change that was taken. */
	readonly change: ExplorerChange | null;
}

export interface ExplorerChange {
	readonly open: boolean;
	readonly reason: string;
}

export interface ExplorerLogEntry extends ExplorerTransition {
	readonly id: number;
	/** Milliseconds since the preview document loaded. */
	readonly at: number;
}

/**
 * The preview iframe's document. `load` counts documents, so a reaction to a new document runs
 * once per document even when the same page is loaded again.
 */
export type ExplorerPreview =
	| { readonly kind: 'none' }
	| { readonly kind: 'loading'; readonly src: string; readonly load: number; readonly loadedAt: number }
	| { readonly kind: 'ready'; readonly src: string; readonly load: number; readonly loadedAt: number };

export type ExplorerSize =
	{ readonly kind: 'unmeasured' } | { readonly kind: 'measured'; readonly width: number; readonly height: number };

export interface ExplorerState {
	readonly filter: string;
	/** Components the user expanded or collapsed against their default (see `explorerExpanded`). */
	readonly toggled: readonly string[];
	readonly tab: ExplorerTab;
	readonly viewport: ExplorerViewport;
	readonly previewTheme: ExplorerPreviewTheme;
	readonly previewDirection: ExplorerDirection;
	readonly chromeDirection: ExplorerDirection;
	readonly reducedMotion: boolean;
	readonly preview: ExplorerPreview;
	readonly size: ExplorerSize;
	readonly log: readonly ExplorerLogEntry[];
	readonly logScope: ExplorerLogScope;
	readonly nextLogId: number;
	readonly traceFilter: ExplorerTraceFilter;
	readonly palette: boolean;
	/** The side panel shown as a sheet below the wide layout's breakpoint, if any. */
	readonly sheet: ExplorerPanel | null;
}

export type ExplorerEvent =
	| { readonly type: 'filter-changed'; readonly filter: string }
	| { readonly type: 'component-toggled'; readonly component: string }
	| { readonly type: 'tab-selected'; readonly tab: ExplorerTab }
	| { readonly type: 'viewport-selected'; readonly viewport: ExplorerViewport }
	| { readonly type: 'preview-theme-selected'; readonly theme: ExplorerPreviewTheme }
	| { readonly type: 'preview-direction-selected'; readonly direction: ExplorerDirection }
	| { readonly type: 'chrome-direction-selected'; readonly direction: ExplorerDirection }
	| { readonly type: 'reduced-motion-changed'; readonly reduced: boolean }
	| { readonly type: 'log-scope-selected'; readonly scope: ExplorerLogScope }
	| { readonly type: 'log-cleared' }
	| { readonly type: 'trace-filter-selected'; readonly filter: ExplorerTraceFilter }
	| { readonly type: 'palette-open-changed'; readonly open: boolean }
	| { readonly type: 'sheet-open-changed'; readonly panel: ExplorerPanel; readonly open: boolean }
	| { readonly type: 'story-chosen' }
	| { readonly type: 'preview-loaded'; readonly src: string; readonly at: number }
	| { readonly type: 'preview-ready'; readonly src: string }
	| { readonly type: 'preview-resized'; readonly width: number; readonly height: number }
	| { readonly type: 'transition-reported'; readonly transition: ExplorerTransition; readonly at: number };

export const EXPLORER_LOG_LIMIT = 500;

export function initialExplorerState(): ExplorerState {
	return {
		filter: '',
		toggled: [],
		tab: 'preview',
		viewport: 'full',
		previewTheme: 'app',
		previewDirection: 'ltr',
		chromeDirection: 'ltr',
		reducedMotion: false,
		preview: { kind: 'none' },
		size: { kind: 'unmeasured' },
		log: [],
		logScope: 'changes',
		nextLogId: 1,
		traceFilter: 'all',
		palette: false,
		sheet: null,
	};
}

export function nextExplorerState(state: ExplorerState, event: ExplorerEvent): ExplorerState {
	switch (event.type) {
		case 'filter-changed':
			return { ...state, filter: event.filter };
		case 'component-toggled':
			return {
				...state,
				toggled: state.toggled.includes(event.component)
					? state.toggled.filter((id) => id !== event.component)
					: [...state.toggled, event.component],
			};
		case 'tab-selected':
			return { ...state, tab: event.tab };
		case 'viewport-selected':
			return { ...state, viewport: event.viewport };
		case 'preview-theme-selected':
			return { ...state, previewTheme: event.theme };
		case 'preview-direction-selected':
			return { ...state, previewDirection: event.direction };
		case 'chrome-direction-selected':
			return { ...state, chromeDirection: event.direction };
		case 'reduced-motion-changed':
			return { ...state, reducedMotion: event.reduced };
		case 'log-scope-selected':
			return { ...state, logScope: event.scope };
		case 'log-cleared':
			return { ...state, log: [] };
		case 'trace-filter-selected':
			return { ...state, traceFilter: event.filter };
		case 'palette-open-changed':
			return { ...state, palette: event.open };
		case 'sheet-open-changed':
			return { ...state, sheet: event.open ? event.panel : state.sheet === event.panel ? null : state.sheet };
		case 'story-chosen':
			return { ...state, palette: false, sheet: state.sheet === 'navigation' ? null : state.sheet };
		case 'preview-loaded': {
			const load = state.preview.kind === 'none' ? 1 : state.preview.load + 1;
			return { ...state, preview: { kind: 'loading', src: event.src, load, loadedAt: event.at }, log: [] };
		}
		case 'preview-ready':
			return state.preview.kind === 'loading' && state.preview.src === event.src
				? { ...state, preview: { ...state.preview, kind: 'ready' } }
				: state;
		case 'preview-resized':
			return { ...state, size: { kind: 'measured', width: event.width, height: event.height } };
		case 'transition-reported': {
			if (state.preview.kind === 'none') return state;
			const entry: ExplorerLogEntry = {
				...event.transition,
				id: state.nextLogId,
				at: Math.max(0, event.at - state.preview.loadedAt),
			};
			return { ...state, log: [...state.log, entry].slice(-EXPLORER_LOG_LIMIT), nextLogId: state.nextLogId + 1 };
		}
	}
}

/**
 * Whether a component's stories show in the sidebar. A filter shows every match. Otherwise the new
 * overlays and the selected component start open, the rest closed, and a toggle flips that.
 */
export function explorerExpanded(
	state: ExplorerState,
	id: string,
	group: 'next' | 'other',
	selected: boolean,
): boolean {
	if (state.filter.trim() !== '') return true;
	return (group === 'next' || selected) !== state.toggled.includes(id);
}

/**
 * Whether a transition opened or closed its popover, and why. A user's request carries its reason;
 * a popover opened or closed from code (its `open` input, as `HlmDialogService` does) requests
 * nothing, so its state kinds tell, and the event is the reason.
 */
export function explorerOpenChange(entry: ExplorerTransition): ExplorerChange | null {
	if (entry.change !== null) return entry.change;
	const opened = entry.from !== 'open' && entry.to === 'open';
	const closed = entry.from === 'open' && entry.to !== 'open';
	return opened || closed ? { open: opened, reason: entry.event } : null;
}

/** The entries that opened or closed a popover. */
export function explorerOpenChanges(log: readonly ExplorerLogEntry[]): readonly ExplorerLogEntry[] {
	return log.filter((entry) => explorerOpenChange(entry) !== null);
}

/** The entries the log shows: every transition, or only those that opened or closed a popover. */
export function explorerVisibleLog(state: ExplorerState): readonly ExplorerLogEntry[] {
	return state.logScope === 'all' ? state.log : explorerOpenChanges(state.log);
}

/** Whether a listener refused the change the event asked for. */
export function explorerRefused(entry: ExplorerTransition): boolean {
	return entry.requested !== null && entry.change === null;
}

/**
 * `close · escape-key`, `open · trigger-press`, `refused open · trigger-press`, or the event of a
 * transition that asked for no change.
 */
export function explorerLogLabel(entry: ExplorerTransition): string {
	if (entry.requested !== null && explorerRefused(entry)) {
		return `refused ${entry.requested.open ? 'open' : 'close'} · ${entry.requested.reason}`;
	}
	const change = explorerOpenChange(entry);
	return change === null ? entry.event : `${change.open ? 'open' : 'close'} · ${change.reason}`;
}

export function explorerTime(ms: number): string {
	const seconds = ms / 1000;
	return seconds < 60 ? `${seconds.toFixed(2)}s` : `${Math.floor(seconds / 60)}m ${(seconds % 60).toFixed(1)}s`;
}
