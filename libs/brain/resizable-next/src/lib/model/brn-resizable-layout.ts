import {
	BRN_LAYOUT_FRACTION_DIGITS,
	BRN_LAYOUT_TOTAL,
	BRN_LAYOUT_TOTAL_TOLERANCE,
	brnArraysEqual,
	brnCompareLayoutNumbers,
	brnFormatLayoutNumber,
	brnLayoutNumbersEqual,
} from './brn-resizable-numbers';

export type BrnLayout = Readonly<Record<string, number>>;

export type BrnResizeTrigger = 'imperative-api' | 'keyboard' | 'pointer';

export interface BrnPanelConstraints {
	readonly panelId: string;
	readonly collapsedSize: number;
	readonly collapsible: boolean;
	readonly defaultSize: number | null;
	readonly minSize: number;
	readonly maxSize: number;
}

export type BrnLayoutValidation =
	{ readonly kind: 'valid'; readonly layout: BrnLayout } | { readonly kind: 'invalid'; readonly reason: string };

export interface BrnSeparatorAria {
	readonly valueControls: string;
	readonly valueMin: number;
	readonly valueMax: number;
	readonly valueNow: number;
}

export function brnLayoutValues(layout: BrnLayout, constraints: readonly BrnPanelConstraints[]): number[] {
	return constraints.map((panel) => layout[panel.panelId] ?? 0);
}

export function brnLayoutOf(sizes: readonly number[], constraints: readonly BrnPanelConstraints[]): BrnLayout {
	return Object.fromEntries(constraints.map((panel, index) => [panel.panelId, sizes[index] ?? 0]));
}

export function brnLayoutsEqual(first: BrnLayout, second: BrnLayout): boolean {
	const keys = Object.keys(first);
	if (keys.length !== Object.keys(second).length) return false;
	return keys.every((id) => {
		const other = second[id];
		const own = first[id];
		return other !== undefined && own !== undefined && brnCompareLayoutNumbers(own, other) === 0;
	});
}

export function brnValidatePanelSize(panel: BrnPanelConstraints, size: number): number {
	const opened = brnCompareLayoutNumbers(size, panel.minSize) < 0 ? snapBelowMinimum(panel, size) : size;
	return brnFormatLayoutNumber(Math.min(panel.maxSize, opened));
}

function snapBelowMinimum(panel: BrnPanelConstraints, size: number): number {
	if (!panel.collapsible) return panel.minSize;
	const halfway = (panel.collapsedSize + panel.minSize) / 2;
	return brnCompareLayoutNumbers(size, halfway) < 0 ? panel.collapsedSize : panel.minSize;
}

function validateAt(constraints: readonly BrnPanelConstraints[], index: number, size: number): number {
	const panel = constraints[index];
	return panel === undefined ? size : brnValidatePanelSize(panel, size);
}

function collapsedAt(constraints: readonly BrnPanelConstraints[], index: number, size: number): boolean {
	const panel = constraints[index];
	return panel !== undefined && panel.collapsible && brnLayoutNumbersEqual(size, panel.collapsedSize);
}

function atMinimum(constraints: readonly BrnPanelConstraints[], index: number, size: number): boolean {
	const panel = constraints[index];
	return panel !== undefined && panel.collapsible && brnLayoutNumbersEqual(size, panel.minSize);
}

function keyboardDelta(
	delta: number,
	initial: readonly number[],
	constraints: readonly BrnPanelConstraints[],
	pivots: readonly [number, number],
): number {
	const [first, second] = pivots;
	const expanding = delta < 0 ? second : first;
	const expandingSize = initial[expanding] ?? 0;
	const expanded = collapsedAt(constraints, expanding, expandingSize)
		? atLeast(delta, (constraints[expanding]?.minSize ?? 0) - expandingSize)
		: delta;
	const collapsing = expanded < 0 ? first : second;
	const collapsingSize = initial[collapsing] ?? 0;
	return atMinimum(constraints, collapsing, collapsingSize)
		? atLeast(expanded, collapsingSize - (constraints[collapsing]?.collapsedSize ?? 0))
		: expanded;
}

function atLeast(delta: number, magnitude: number): number {
	if (brnCompareLayoutNumbers(magnitude, Math.abs(delta)) <= 0) return delta;
	return delta < 0 ? -magnitude : magnitude;
}

function availableDelta(
	delta: number,
	initial: readonly number[],
	constraints: readonly BrnPanelConstraints[],
	pivots: readonly [number, number],
): number {
	const step = delta < 0 ? 1 : -1;
	const indices: number[] = [];
	for (let index = delta < 0 ? pivots[1] : pivots[0]; index >= 0 && index < constraints.length; index += step) {
		indices.push(index);
	}
	const available = indices.reduce(
		(total, index) => total + validateAt(constraints, index, BRN_LAYOUT_TOTAL) - (initial[index] ?? 0),
		0,
	);
	const magnitude = Math.min(Math.abs(delta), Math.abs(available));
	return delta < 0 ? -magnitude : magnitude;
}

function reachedDelta(applied: number, delta: number): boolean {
	return (
		applied
			.toFixed(BRN_LAYOUT_FRACTION_DIGITS)
			.localeCompare(Math.abs(delta).toFixed(BRN_LAYOUT_FRACTION_DIGITS), undefined, { numeric: true }) >= 0
	);
}

interface Shrunk {
	readonly sizes: readonly number[];
	readonly applied: number;
}

function shrink(
	delta: number,
	initial: readonly number[],
	constraints: readonly BrnPanelConstraints[],
	pivots: readonly [number, number],
): Shrunk {
	const sizes = [...initial];
	const step = delta < 0 ? -1 : 1;
	let applied = 0;
	for (let index = delta < 0 ? pivots[0] : pivots[1]; index >= 0 && index < constraints.length; index += step) {
		const previous = initial[index] ?? 0;
		const safe = validateAt(constraints, index, previous - (Math.abs(delta) - applied));
		if (brnLayoutNumbersEqual(previous, safe)) continue;
		applied += previous - safe;
		sizes[index] = safe;
		if (reachedDelta(applied, delta)) break;
	}
	return { sizes, applied };
}

function grow(
	delta: number,
	shrunk: Shrunk,
	initial: readonly number[],
	constraints: readonly BrnPanelConstraints[],
	pivots: readonly [number, number],
): number[] {
	const sizes = [...shrunk.sizes];
	const pivot = delta < 0 ? pivots[1] : pivots[0];
	const unsafe = (initial[pivot] ?? 0) + shrunk.applied;
	const safe = validateAt(constraints, pivot, unsafe);
	sizes[pivot] = safe;
	if (brnLayoutNumbersEqual(safe, unsafe)) return sizes;
	let remaining = unsafe - safe;
	const step = delta > 0 ? -1 : 1;
	for (let index = pivot; index >= 0 && index < constraints.length; index += step) {
		const previous = sizes[index] ?? 0;
		const next = validateAt(constraints, index, previous + remaining);
		if (!brnLayoutNumbersEqual(previous, next)) {
			remaining -= next - previous;
			sizes[index] = next;
		}
		if (brnLayoutNumbersEqual(remaining, 0)) break;
	}
	return sizes;
}

export interface BrnAdjustLayout {
	readonly delta: number;
	readonly initialLayout: BrnLayout;
	readonly prevLayout: BrnLayout;
	readonly panelConstraints: readonly BrnPanelConstraints[];
	readonly pivotIndices: readonly [number, number];
	readonly trigger: BrnResizeTrigger;
}

export function brnAdjustLayoutByDelta(request: BrnAdjustLayout): BrnLayout {
	const { initialLayout, prevLayout, panelConstraints: constraints, pivotIndices: pivots, trigger } = request;
	if (brnLayoutNumbersEqual(request.delta, 0)) return initialLayout;
	const initial = brnLayoutValues(initialLayout, constraints);
	const previous = brnLayoutValues(prevLayout, constraints);
	const keyed = trigger === 'keyboard' ? keyboardDelta(request.delta, initial, constraints, pivots) : request.delta;
	const delta = availableDelta(keyed, initial, constraints, pivots);
	const shrunk = shrink(delta, initial, constraints, pivots);
	if (brnArraysEqual(previous, shrunk.sizes)) return prevLayout;
	const sizes = grow(delta, shrunk, initial, constraints, pivots);
	const total = sizes.reduce((sum, size) => sum + size, 0);
	if (!brnLayoutNumbersEqual(total, BRN_LAYOUT_TOTAL, BRN_LAYOUT_TOTAL_TOLERANCE)) return prevLayout;
	return brnLayoutOf(sizes, constraints);
}

export function brnValidateLayout(layout: BrnLayout, constraints: readonly BrnPanelConstraints[]): BrnLayoutValidation {
	const requested = Object.values(layout);
	if (requested.length !== constraints.length) {
		return {
			kind: 'invalid',
			reason: `Invalid ${constraints.length} panel layout: ${requested.map((size) => `${size}%`).join(', ')}`,
		};
	}
	const values = brnLayoutValues(layout, constraints);
	const total = values.reduce((sum, size) => sum + size, 0);
	const normalized =
		values.length > 0 && !brnLayoutNumbersEqual(total, BRN_LAYOUT_TOTAL)
			? values.map((size) => (BRN_LAYOUT_TOTAL / total) * size)
			: values;
	const clamped = normalized.map((size, index) => validateAt(constraints, index, size));
	let remaining = normalized.reduce((sum, size, index) => sum + size - (clamped[index] ?? 0), 0);
	const sizes = [...clamped];
	for (let index = 0; index < constraints.length && !brnLayoutNumbersEqual(remaining, 0); index++) {
		const previous = sizes[index] ?? 0;
		const next = validateAt(constraints, index, previous + remaining);
		if (previous === next) continue;
		remaining -= next - previous;
		sizes[index] = next;
	}
	return { kind: 'valid', layout: brnLayoutOf(sizes, constraints) };
}

export function brnValidLayoutOr(
	layout: BrnLayout,
	constraints: readonly BrnPanelConstraints[],
	fallback: BrnLayout,
): BrnLayout {
	const validation = brnValidateLayout(layout, constraints);
	switch (validation.kind) {
		case 'valid': {
			return validation.layout;
		}
		case 'invalid': {
			return fallback;
		}
	}
}

export function brnDefaultLayout(constraints: readonly BrnPanelConstraints[]): BrnLayout {
	const explicit = constraints.flatMap((panel) =>
		panel.defaultSize === null ? [] : [brnFormatLayoutNumber(panel.defaultSize)],
	);
	const total = explicit.reduce((sum, size) => sum + size, 0);
	const remaining = constraints.length - explicit.length;
	const share = remaining === 0 ? 0 : brnFormatLayoutNumber((BRN_LAYOUT_TOTAL - total) / remaining);
	return Object.fromEntries(
		constraints.map((panel) => [
			panel.panelId,
			panel.defaultSize === null ? share : brnFormatLayoutNumber(panel.defaultSize),
		]),
	);
}

export function brnSeparatorAria(
	layout: BrnLayout,
	constraints: readonly BrnPanelConstraints[],
	panelIndex: number,
): BrnSeparatorAria | null {
	const panel = constraints[panelIndex];
	if (panel === undefined) return null;
	const size = layout[panel.panelId] ?? 0;
	const pivotIndices: readonly [number, number] = [panelIndex, panelIndex + 1];
	const reach = (target: number): number => {
		const adjusted = brnAdjustLayoutByDelta({
			delta: target - size,
			initialLayout: layout,
			prevLayout: layout,
			panelConstraints: constraints,
			pivotIndices,
			trigger: 'imperative-api',
		});
		return brnValidLayoutOr(adjusted, constraints, layout)[panel.panelId] ?? size;
	};
	return {
		valueControls: panel.panelId,
		valueMin: reach(panel.collapsible ? panel.collapsedSize : panel.minSize),
		valueMax: reach(panel.maxSize),
		valueNow: size,
	};
}

export function brnDuplicateId(ids: readonly string[]): string | null {
	return ids.find((id, index) => ids.indexOf(id) !== index) ?? null;
}
