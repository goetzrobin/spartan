import type { BrnPx } from '@spartan-ng/brain/core';
import type { BrnCursorEdge } from './brn-resizable-cursor';
import type { BrnOffsetBox } from './brn-resizable-hit-regions';
import type { BrnLayout } from './brn-resizable-layout';
import type { BrnPanelInputs } from './brn-resizable-units';

export type BrnOrientation = 'horizontal' | 'vertical';
export type BrnReadingDirection = 'ltr' | 'rtl';
export type BrnSeparatorState = 'inactive' | 'hover' | 'active';
export type BrnResizeKey = 'ArrowLeft' | 'ArrowRight' | 'ArrowUp' | 'ArrowDown' | 'Home' | 'End' | 'Enter';
export type BrnPivots = readonly [number, number];

export type BrnAxisSign = 1 | -1;

export interface BrnOrientedPivots {
	readonly indices: BrnPivots;
	readonly primary: number;
	readonly sign: BrnAxisSign;
}
export type BrnFocusDirection = 'forward' | 'backward';
export type BrnResizableDecision = 'consumed' | 'ignored';

export const BRN_RESIZABLE_PRIMARY_BUTTON = 0;
export const BRN_RESIZABLE_STORAGE_PREFIX = 'spartan-resizable';

export interface BrnPanelSizeReport {
	readonly asPercentage: number;
	readonly inPixels: BrnPx;
}

export interface BrnStoredLayout {
	readonly key: string;
	readonly layout: BrnLayout;
}

export interface BrnSeparation<Panel, Handle> {
	readonly panels: readonly [Panel, Panel];
	readonly handle: Handle | null;
}

export type BrnLayoutState =
	{ readonly kind: 'unmeasured' } | { readonly kind: 'resolved'; readonly layout: BrnLayout };

export type BrnResizableInteraction<Panel, Handle> =
	| { readonly kind: 'idle' }
	| { readonly kind: 'hovering'; readonly region: BrnSeparation<Panel, Handle> }
	| {
			readonly kind: 'dragging';
			readonly region: BrnSeparation<Panel, Handle>;
			readonly pointerId: number;
			readonly origin: BrnPx;
			readonly startLayout: BrnLayout;
			readonly edge: BrnCursorEdge;
	  };

export interface BrnResizableLive<Panel, Handle> {
	readonly kind: 'live';
	readonly panels: readonly Panel[];
	readonly groupSize: BrnPx;
	readonly layout: BrnLayoutState;
	readonly layouts: readonly BrnStoredLayout[];
	readonly expanded: Readonly<Record<string, number>>;
	readonly interaction: BrnResizableInteraction<Panel, Handle>;
}

export type BrnResizableState<Panel, Handle> = BrnResizableLive<Panel, Handle> | { readonly kind: 'destroyed' };

export interface BrnPanelEnvironment {
	readonly inputs: BrnPanelInputs;
	readonly fontSize: BrnPx;
	readonly rootFontSize: BrnPx;
	readonly viewportWidth: BrnPx;
	readonly viewportHeight: BrnPx;
}

export interface BrnSavedLayoutText {
	readonly key: string;
	readonly text: string | null;
}

export interface BrnResizableContext<Panel, Handle> {
	readonly environments: ReadonlyMap<Panel, BrnPanelEnvironment>;
	readonly handles: readonly Handle[];
	readonly inert: readonly Handle[];
	readonly input: readonly number[];
	readonly defaultLayout: BrnLayout | null;
	readonly autoSaveId: string | null;
	readonly saved: BrnSavedLayoutText | null;
	readonly orientation: BrnOrientation;
	readonly direction: BrnReadingDirection;
	readonly disabled: boolean;
	readonly keyboardStep: number;
}

export interface BrnElementOffset<Item> {
	readonly item: Item;
	readonly box: BrnOffsetBox;
}

export type BrnResizableEvent<Panel, Handle> =
	| { readonly type: 'measured'; readonly groupSize: BrnPx }
	| { readonly type: 'panel-added'; readonly panel: Panel; readonly offsets: readonly BrnElementOffset<Panel>[] }
	| { readonly type: 'panel-removed'; readonly panel: Panel }
	| { readonly type: 'panel-input-changed'; readonly panel: Panel }
	| { readonly type: 'layout-input-changed'; readonly value: readonly number[] }
	| { readonly type: 'destroyed' }
	| {
			readonly type: 'pointer-moved';
			readonly pointerId: number;
			readonly position: BrnPx;
			readonly region: BrnSeparation<Panel, Handle> | null;
	  }
	| { readonly type: 'pointer-left' }
	| {
			readonly type: 'pointer-pressed';
			readonly pointerId: number;
			readonly button: number;
			readonly position: BrnPx;
			readonly region: BrnSeparation<Panel, Handle> | null;
	  }
	| {
			readonly type: 'pointer-released';
			readonly pointerId: number;
			readonly region: BrnSeparation<Panel, Handle> | null;
	  }
	| { readonly type: 'pointer-cancelled'; readonly pointerId: number }
	| { readonly type: 'pointer-capture-lost'; readonly pointerId: number }
	| {
			readonly type: 'key-pressed';
			readonly handle: Handle;
			readonly key: BrnResizeKey;
			readonly around: BrnSeparation<Panel, Handle> | null;
	  }
	| { readonly type: 'cycle-key-pressed'; readonly handle: Handle; readonly direction: BrnFocusDirection }
	| {
			readonly type: 'handle-double-clicked';
			readonly handle: Handle;
			readonly around: BrnSeparation<Panel, Handle> | null;
	  }
	| { readonly type: 'program-layout'; readonly layout: BrnLayout }
	| { readonly type: 'program-resize'; readonly panel: Panel; readonly size: number }
	| { readonly type: 'program-collapse'; readonly panel: Panel }
	| { readonly type: 'program-expand'; readonly panel: Panel };

export type BrnResizableCommand<Handle> =
	| { readonly type: 'capture-pointer'; readonly pointerId: number }
	| { readonly type: 'release-pointer'; readonly pointerId: number }
	| { readonly type: 'focus-handle'; readonly handle: Handle }
	| { readonly type: 'drag-started' }
	| { readonly type: 'drag-ended' }
	| { readonly type: 'report-layout'; readonly values: readonly number[] }
	| { readonly type: 'complete-layout'; readonly values: readonly number[] }
	| { readonly type: 'save-layout'; readonly key: string; readonly layout: BrnLayout }
	| {
			readonly type: 'panel-resized';
			readonly panelId: string;
			readonly size: BrnPanelSizeReport;
			readonly previous: BrnPanelSizeReport | null;
	  };

export interface BrnResizableStep<Panel, Handle> {
	readonly state: BrnResizableState<Panel, Handle>;
	readonly commands: readonly BrnResizableCommand<Handle>[];
	readonly result: BrnResizableDecision;
}

export function brnInitialResizableState<Panel, Handle>(groupSize: BrnPx): BrnResizableState<Panel, Handle> {
	return {
		kind: 'live',
		panels: [],
		groupSize,
		layout: { kind: 'unmeasured' },
		layouts: [],
		expanded: {},
		interaction: { kind: 'idle' },
	};
}
