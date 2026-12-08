import type { BrnOrientation } from './brn-resizable-model';

export type BrnCursorState = 'inactive' | 'hover' | 'active';
export type BrnCursorEdge = 'none' | 'min' | 'max';

export interface BrnCursorLimit {
	readonly horizontal: BrnCursorEdge;
	readonly vertical: BrnCursorEdge;
}

export interface BrnCursorGroup {
	readonly orientation: BrnOrientation;
	readonly disableCursor: boolean;
}

export interface BrnCursorRequest {
	readonly state: BrnCursorState;
	readonly groups: readonly BrnCursorGroup[];
	readonly limit: BrnCursorLimit;
	readonly advanced: boolean;
}

export const BRN_NO_CURSOR_LIMIT: BrnCursorLimit = { horizontal: 'none', vertical: 'none' };

const LIMIT_CURSORS: Readonly<Record<BrnCursorEdge, Readonly<Record<BrnCursorEdge, string | null>>>> = {
	min: { min: 'se-resize', max: 'ne-resize', none: 'e-resize' },
	max: { min: 'sw-resize', max: 'nw-resize', none: 'w-resize' },
	none: { min: 's-resize', max: 'n-resize', none: null },
};

function limitCursor(limit: BrnCursorLimit): string | null {
	return LIMIT_CURSORS[limit.horizontal][limit.vertical];
}

function counts(state: BrnCursorState, groups: readonly BrnCursorGroup[]): readonly [number, number] {
	if (state === 'inactive') return [0, 0];
	const active = groups.filter((group) => !group.disableCursor);
	return [
		active.filter((group) => group.orientation === 'horizontal').length,
		active.filter((group) => group.orientation === 'vertical').length,
	];
}

export function brnCursorStyle(request: BrnCursorRequest): string | null {
	const [horizontal, vertical] = counts(request.state, request.groups);
	if (horizontal === 0 && vertical === 0) return null;
	const limited = request.state === 'active' && request.advanced ? limitCursor(request.limit) : null;
	if (limited !== null) return limited;
	if (horizontal > 0 && vertical > 0) return request.advanced ? 'move' : 'grab';
	if (horizontal > 0) return request.advanced ? 'ew-resize' : 'col-resize';
	return request.advanced ? 'ns-resize' : 'row-resize';
}
