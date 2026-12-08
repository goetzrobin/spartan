import type { BrnPx } from '@spartan-ng/brain/core';
import type { BrnCursorEdge } from './brn-resizable-cursor';
import type { BrnLayout, BrnPanelConstraints } from './brn-resizable-layout';

export type BrnOrientation = 'horizontal' | 'vertical';
export type BrnReadingDirection = 'ltr' | 'rtl';
export type BrnSeparatorState = 'inactive' | 'hover' | 'active';
export type BrnResizeKey = 'ArrowLeft' | 'ArrowRight' | 'ArrowUp' | 'ArrowDown' | 'Home' | 'End' | 'Enter';
export type BrnPivots = readonly [number, number];
export type BrnFocusDirection = 'forward' | 'backward';

export const BRN_RESIZABLE_PRIMARY_BUTTON = 0;

export interface BrnPanelSizeReport {
	readonly asPercentage: number;
	readonly inPixels: number;
}

export interface BrnStoredLayout {
	readonly key: string;
	readonly layout: BrnLayout;
}

export type BrnLayoutInput = { readonly kind: 'unseen' } | { readonly kind: 'seen'; readonly value: readonly number[] };

export type BrnResizableInteraction<Handle> =
	| { readonly kind: 'idle' }
	| { readonly kind: 'hovering'; readonly handle: Handle }
	| {
			readonly kind: 'dragging';
			readonly handle: Handle;
			readonly pointerId: number;
			readonly origin: BrnPx;
			readonly startLayout: BrnLayout;
			readonly edge: BrnCursorEdge;
	  };

export interface BrnResizableState<Panel, Handle> {
	readonly layouts: readonly BrnStoredLayout[];
	readonly reported: BrnLayout;
	readonly expanded: Readonly<Record<string, number>>;
	readonly input: BrnLayoutInput;
	readonly removed: readonly Panel[];
	readonly interaction: BrnResizableInteraction<Handle>;
	readonly groupSize: BrnPx;
}

export interface BrnResizableContext<Panel, Handle> {
	readonly panels: readonly Panel[];
	readonly handles: readonly Handle[];
	readonly inert: readonly Handle[];
	readonly constraints: readonly BrnPanelConstraints[];
	readonly layout: BrnLayout;
	readonly input: readonly number[];
	readonly orientation: BrnOrientation;
	readonly direction: BrnReadingDirection;
	readonly disabled: boolean;
	readonly keyboardStep: number;
}

export type BrnResizableEvent<Panel, Handle> =
	| { readonly type: 'measured'; readonly groupSize: BrnPx }
	| { readonly type: 'panel-rendered' }
	| { readonly type: 'panel-removed'; readonly panel: Panel }
	| { readonly type: 'layout-resolved'; readonly layout: BrnLayout }
	| { readonly type: 'pointer-entered'; readonly handle: Handle }
	| { readonly type: 'pointer-left'; readonly handle: Handle }
	| {
			readonly type: 'pointer-pressed';
			readonly handle: Handle;
			readonly pointerId: number;
			readonly button: number;
			readonly position: BrnPx;
	  }
	| {
			readonly type: 'pointer-moved';
			readonly handle: Handle;
			readonly pointerId: number;
			readonly position: BrnPx;
			readonly pivots: BrnPivots;
	  }
	| { readonly type: 'pointer-released'; readonly handle: Handle; readonly pointerId: number }
	| { readonly type: 'key-pressed'; readonly handle: Handle; readonly key: BrnResizeKey; readonly pivots: BrnPivots }
	| { readonly type: 'cycle-key-pressed'; readonly handle: Handle; readonly direction: BrnFocusDirection }
	| { readonly type: 'handle-double-clicked'; readonly handle: Handle; readonly pivots: BrnPivots }
	| { readonly type: 'program-layout'; readonly layout: BrnLayout }
	| { readonly type: 'program-resize'; readonly index: number; readonly size: number }
	| { readonly type: 'program-collapse'; readonly index: number }
	| { readonly type: 'program-expand'; readonly index: number };

export type BrnResizableCommand<Handle> =
	| { readonly type: 'capture-pointer'; readonly handle: Handle; readonly pointerId: number }
	| { readonly type: 'release-pointer'; readonly handle: Handle; readonly pointerId: number }
	| { readonly type: 'focus-handle'; readonly handle: Handle }
	| { readonly type: 'drag-started' }
	| { readonly type: 'drag-ended' }
	| { readonly type: 'consume-event' }
	| { readonly type: 'report-layout'; readonly values: readonly number[] }
	| { readonly type: 'complete-layout'; readonly layout: BrnLayout; readonly values: readonly number[] }
	| {
			readonly type: 'panel-resized';
			readonly panelId: string;
			readonly size: BrnPanelSizeReport;
			readonly previous: BrnPanelSizeReport | null;
	  };

export interface BrnResizableStep<Panel, Handle> {
	readonly state: BrnResizableState<Panel, Handle>;
	readonly commands: readonly BrnResizableCommand<Handle>[];
}

export function brnInitialResizableState<Panel, Handle>(groupSize: BrnPx): BrnResizableState<Panel, Handle> {
	return {
		layouts: [],
		reported: {},
		expanded: {},
		input: { kind: 'unseen' },
		removed: [],
		interaction: { kind: 'idle' },
		groupSize,
	};
}
