import {
	brnDefaultLayout,
	type BrnLayout,
	brnLayoutOf,
	type BrnPanelConstraints,
	brnValidateLayout,
	brnValidLayoutOr,
} from './brn-resizable-layout';
import {
	BRN_RESIZABLE_STORAGE_PREFIX,
	type BrnGroupOptions,
	type BrnLayoutSource,
	type BrnPendingInput,
	type BrnResizableLive,
	type BrnSavedLayout,
	type BrnSavedRead,
	type BrnStoredLayout,
} from './brn-resizable-model';
import { BRN_LAYOUT_TOTAL } from './brn-resizable-numbers';

export interface BrnRequestedLayout {
	readonly layout: BrnLayout;
	readonly source: BrnLayoutSource;
}

export function brnLayoutKey(ids: readonly string[]): string {
	return ids.join(',');
}

export function brnStorageKey(groupId: string, ids: readonly string[]): string {
	return [BRN_RESIZABLE_STORAGE_PREFIX, groupId, ...ids].join(':');
}

export function brnStoredLayout(layouts: readonly BrnStoredLayout[], key: string): BrnLayout | null {
	return layouts.find((stored) => stored.key === key)?.layout ?? null;
}

export function brnWithStoredLayout(
	layouts: readonly BrnStoredLayout[],
	key: string,
	layout: BrnLayout,
): readonly BrnStoredLayout[] {
	return [...layouts.filter((stored) => stored.key !== key), { key, layout }];
}

function parsed(text: string): unknown {
	try {
		return JSON.parse(text);
	} catch {
		return undefined;
	}
}

export function brnParseSavedLayout(text: string | null): BrnSavedLayout {
	if (text === null) return { kind: 'absent' };
	const value = parsed(text);
	if (typeof value !== 'object' || value === null || Array.isArray(value)) return { kind: 'corrupt' };
	const entries: readonly (readonly [string, unknown])[] = Object.entries(value);
	const sizes = entries.flatMap(([id, size]) =>
		typeof size === 'number' && Number.isFinite(size) ? [[id, size] as const] : [],
	);
	return sizes.length === entries.length ? { kind: 'layout', layout: Object.fromEntries(sizes) } : { kind: 'corrupt' };
}

function matches(layout: BrnLayout | null, ids: readonly string[]): layout is BrnLayout {
	if (layout === null) return false;
	return Object.keys(layout).length === ids.length && ids.every((id) => layout[id] !== undefined);
}

function fromValues(values: readonly number[], constraints: readonly BrnPanelConstraints[]): BrnLayout {
	return Object.fromEntries(constraints.map((panel, index) => [panel.panelId, values[index] ?? 0]));
}

function initialLayout(constraints: readonly BrnPanelConstraints[], input: readonly number[]): BrnLayout {
	const withInput = constraints.map((panel, index) => ({
		...panel,
		defaultSize: panel.defaultSize ?? input[index] ?? null,
	}));
	return brnDefaultLayout(withInput);
}

function carriedOver(previous: BrnLayout, constraints: readonly BrnPanelConstraints[]): BrnLayout {
	const count = constraints.length;
	const known = constraints.map((panel) => previous[panel.panelId] ?? null);
	const added = constraints.map((panel, index) =>
		known[index] === null ? (panel.defaultSize ?? BRN_LAYOUT_TOTAL / count) : 0,
	);
	const addedTotal = added.reduce((sum, size) => sum + size, 0);
	const knownTotal = known.reduce<number>((sum, size) => sum + (size ?? 0), 0);
	if (addedTotal <= BRN_LAYOUT_TOTAL && knownTotal > 0) {
		const room = BRN_LAYOUT_TOTAL - addedTotal;
		return fromValues(
			known.map((size, index) => (size === null ? (added[index] ?? 0) : (size / knownTotal) * room)),
			constraints,
		);
	}
	const raw = known.map((size, index) => size ?? added[index] ?? 0);
	const total = raw.reduce((sum, size) => sum + size, 0);
	return fromValues(total > 0 ? raw.map((size) => (size / total) * BRN_LAYOUT_TOTAL) : raw, constraints);
}

export function brnSavedKey(options: BrnGroupOptions, ids: readonly string[]): string | null {
	return options.autoSaveId === null ? null : brnStorageKey(options.autoSaveId, ids);
}

export function brnWithSavedRead(reads: readonly BrnSavedRead[], read: BrnSavedRead): readonly BrnSavedRead[] {
	return [...reads.filter((candidate) => candidate.key !== read.key), read];
}

function savedFor<Panel, Handle>(live: BrnResizableLive<Panel, Handle>, ids: readonly string[]): BrnLayout | null {
	const key = brnSavedKey(live.options, ids);
	const read = live.reads.find((candidate) => candidate.key === key);
	if (read === undefined) return null;
	switch (read.saved.kind) {
		case 'absent':
		case 'corrupt': {
			return null;
		}
		case 'layout': {
			return read.saved.layout;
		}
	}
}

export function brnPendingValues(pending: BrnPendingInput): readonly number[] {
	switch (pending.kind) {
		case 'none': {
			return [];
		}
		case 'pending': {
			return pending.value;
		}
	}
}

export function brnPendingFits(pending: BrnPendingInput, count: number): boolean {
	switch (pending.kind) {
		case 'none': {
			return false;
		}
		case 'pending': {
			return pending.value.length === count;
		}
	}
}

export function brnRequestedLayout<Panel, Handle>(
	live: BrnResizableLive<Panel, Handle>,
	constraints: readonly BrnPanelConstraints[],
): BrnRequestedLayout {
	const ids = constraints.map((panel) => panel.panelId);
	const stored = brnStoredLayout(live.layouts, brnLayoutKey(ids));
	if (matches(stored, ids)) return { layout: stored, source: 'stored' };
	const saved = savedFor(live, ids);
	if (matches(saved, ids)) return { layout: saved, source: 'saved' };
	const defaultLayout = live.options.defaultLayout;
	if (matches(defaultLayout, ids)) return { layout: defaultLayout, source: 'default-layout' };
	const pending = brnPendingValues(live.pendingInput);
	switch (live.layout.kind) {
		case 'unmeasured': {
			return { layout: initialLayout(constraints, pending), source: 'defaults' };
		}
		case 'resolved': {
			return brnPendingFits(live.pendingInput, constraints.length)
				? { layout: brnLayoutOf(pending, constraints), source: 'input' }
				: { layout: carriedOver(live.layout.layout, constraints), source: 'carried-over' };
		}
	}
}

export function brnSettledLayout(
	requested: BrnRequestedLayout,
	constraints: readonly BrnPanelConstraints[],
	pending: BrnPendingInput,
): BrnRequestedLayout {
	const fallback = brnValidLayoutOr(initialLayout(constraints, brnPendingValues(pending)), constraints, {});
	const validation = brnValidateLayout(requested.layout, constraints);
	switch (validation.kind) {
		case 'valid': {
			return { layout: validation.layout, source: requested.source };
		}
		case 'invalid': {
			return { layout: fallback, source: 'defaults' };
		}
	}
}
