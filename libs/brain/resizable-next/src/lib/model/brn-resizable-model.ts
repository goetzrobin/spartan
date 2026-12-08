import type { BrnPx } from '@spartan-ng/brain/core';
import type { BrnCursorEdge } from './brn-resizable-cursor';
import type { BrnOffsetBox } from './brn-resizable-hit-regions';
import type { BrnLayout } from './brn-resizable-layout';
import type { BrnPanelInputs, BrnPanelSize } from './brn-resizable-units';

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

export type BrnLayoutSource =
	'stored' | 'saved' | 'default-layout' | 'input' | 'defaults' | 'carried-over' | 'program' | 'pointer' | 'keyboard';

export type BrnLayoutState<Panel, Handle> =
	| { readonly kind: 'unmeasured' }
	| {
			readonly kind: 'resolved';
			readonly layout: BrnLayout;
			readonly source: BrnLayoutSource;
			readonly interaction: BrnResizableInteraction<Panel, Handle>;
	  };

export type BrnMembership<Panel> =
	{ readonly kind: 'settled' } | { readonly kind: 'awaiting'; readonly panels: readonly Panel[] };

export type BrnPendingInput =
	{ readonly kind: 'none' } | { readonly kind: 'pending'; readonly value: readonly number[] };

export type BrnSavedLayout =
	{ readonly kind: 'absent' } | { readonly kind: 'corrupt' } | { readonly kind: 'layout'; readonly layout: BrnLayout };

export interface BrnSavedRead {
	readonly key: string;
	readonly saved: BrnSavedLayout;
}

export interface BrnPanelMetrics {
	readonly fontSize: BrnPx;
	readonly rootFontSize: BrnPx;
	readonly viewportWidth: BrnPx;
	readonly viewportHeight: BrnPx;
}

export interface BrnPanelEntry<Panel> {
	readonly panel: Panel;
	readonly inputs: BrnPanelInputs;
	readonly metrics: BrnPanelMetrics;
}

export interface BrnPanelMeasure<Panel> {
	readonly panel: Panel;
	readonly metrics: BrnPanelMetrics;
}

export interface BrnGroupOptions {
	readonly orientation: BrnOrientation;
	readonly disabled: boolean;
	readonly keyboardStep: number;
	readonly autoSaveId: string | null;
	readonly defaultLayout: BrnLayout | null;
}

export const BRN_RESIZABLE_KEYBOARD_STEP = 5;

export const BRN_DEFAULT_GROUP_OPTIONS: BrnGroupOptions = {
	orientation: 'horizontal',
	disabled: false,
	keyboardStep: BRN_RESIZABLE_KEYBOARD_STEP,
	autoSaveId: null,
	defaultLayout: null,
};

export interface BrnResizableLive<Panel, Handle> {
	readonly kind: 'live';
	readonly panels: readonly BrnPanelEntry<Panel>[];
	readonly membership: BrnMembership<Panel>;
	readonly groupSize: BrnPx;
	readonly layout: BrnLayoutState<Panel, Handle>;
	readonly pendingInput: BrnPendingInput;
	readonly layouts: readonly BrnStoredLayout[];
	readonly reads: readonly BrnSavedRead[];
	readonly expanded: Readonly<Record<string, number>>;
	readonly options: BrnGroupOptions;
}

export type BrnResizableState<Panel, Handle> = BrnResizableLive<Panel, Handle> | { readonly kind: 'destroyed' };

export interface BrnResizableContext<Handle> {
	readonly handles: readonly Handle[];
	readonly inert: readonly Handle[];
}

export interface BrnElementOffset<Item> {
	readonly item: Item;
	readonly box: BrnOffsetBox;
}

export type BrnResizableEvent<Panel, Handle> =
	| { readonly type: 'measured'; readonly groupSize: BrnPx; readonly metrics: readonly BrnPanelMeasure<Panel>[] }
	| { readonly type: 'panel-announced'; readonly panel: Panel }
	| {
			readonly type: 'panel-added';
			readonly panel: Panel;
			readonly inputs: BrnPanelInputs;
			readonly metrics: BrnPanelMetrics;
			readonly offsets: readonly BrnElementOffset<Panel>[];
	  }
	| { readonly type: 'panel-removed'; readonly panel: Panel }
	| { readonly type: 'panel-input-changed'; readonly panel: Panel; readonly inputs: BrnPanelInputs }
	| { readonly type: 'layout-input-changed'; readonly value: readonly number[] }
	| { readonly type: 'options-changed'; readonly options: BrnGroupOptions }
	| { readonly type: 'storage-changed' }
	| { readonly type: 'layout-loaded'; readonly key: string; readonly text: string | null }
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
			readonly direction: BrnReadingDirection;
	  }
	| { readonly type: 'cycle-key-pressed'; readonly handle: Handle; readonly direction: BrnFocusDirection }
	| {
			readonly type: 'handle-double-clicked';
			readonly handle: Handle;
			readonly around: BrnSeparation<Panel, Handle> | null;
	  }
	| { readonly type: 'program-layout'; readonly layout: BrnLayout }
	| { readonly type: 'program-resize'; readonly panel: Panel; readonly size: BrnPanelSize }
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
	| { readonly type: 'read-layout'; readonly key: string }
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
		membership: { kind: 'settled' },
		groupSize,
		layout: { kind: 'unmeasured' },
		pendingInput: { kind: 'none' },
		layouts: [],
		reads: [],
		expanded: {},
		options: BRN_DEFAULT_GROUP_OPTIONS,
	};
}
