import { isPlatformBrowser } from '@angular/common';
import { booleanAttribute, computed, Directive, DOCUMENT, ElementRef, inject, input, PLATFORM_ID } from '@angular/core';
import { BrnIds } from '@spartan-ng/brain/core';
import { BRN_RESIZABLE_GROUP, type BrnResizableHandleRef, type BrnResizablePanelRef } from './brn-resizable-token';
import { brnCursorStyle } from './model/brn-resizable-cursor';
import type { BrnResizableCommand, BrnResizableEvent, BrnResizeKey } from './model/brn-resizable-model';

const RESIZE_KEYS: readonly BrnResizeKey[] = [
	'ArrowLeft',
	'ArrowRight',
	'ArrowUp',
	'ArrowDown',
	'Home',
	'End',
	'Enter',
];
const CYCLE_KEY = 'F6';
const ADVANCED_CURSOR_QUERY = 'cursor: ew-resize';

function resizeKey(key: string): BrnResizeKey | null {
	return RESIZE_KEYS.find((candidate) => candidate === key) ?? null;
}

function consumes<Handle>(commands: readonly BrnResizableCommand<Handle>[]): boolean {
	return commands.some((command) => command.type === 'consume-event');
}

@Directive({
	selector: 'brn-resizable-handle, [brnResizableHandle], [brnResizeHandle]',
	exportAs: 'brnResizableHandle',
	host: {
		role: 'separator',
		'[id]': 'handleId()',
		'[attr.data-testid]': 'handleId()',
		'[attr.tabindex]': 'disabled() ? null : 0',
		'[attr.aria-orientation]': '_group.orientation() === "vertical" ? "horizontal" : "vertical"',
		'[attr.aria-valuenow]': '_aria()?.valueNow ?? null',
		'[attr.aria-valuemin]': '_aria()?.valueMin ?? null',
		'[attr.aria-valuemax]': '_aria()?.valueMax ?? null',
		'[attr.aria-controls]': '_controls()',
		'[attr.aria-disabled]': '_inert() ? "true" : null',
		'[attr.data-separator]': '_separatorState()',
		'[attr.data-panel-group-direction]': '_group.orientation()',
		'[attr.data-orientation]': '_group.orientation()',
		'[attr.data-disabled]': '_inert() ? "" : null',
		'data-slot': 'resizable-handle',
		'[style.flex-grow]': '0',
		'[style.flex-shrink]': '0',
		'[style.touch-action]': '"none"',
		'[style.cursor]': '_cursor()',
		'(pointerdown)': '_pressed($event)',
		'(pointermove)': '_moved($event)',
		'(pointerup)': '_released($event)',
		'(pointercancel)': '_released($event)',
		'(lostpointercapture)': '_released($event)',
		'(pointerenter)': '_group.send({ type: "pointer-entered", handle: this })',
		'(pointerleave)': '_group.send({ type: "pointer-left", handle: this })',
		'(keydown)': '_keydown($event)',
		'(dblclick)': '_doubleClicked($event)',
	},
})
export class BrnResizableHandle implements BrnResizableHandleRef {
	protected readonly _group = inject(BRN_RESIZABLE_GROUP);
	private readonly _document = inject(DOCUMENT);
	public readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _generatedId = inject(BrnIds).next('brn-resizable-handle-');
	private readonly _advancedCursor =
		isPlatformBrowser(inject(PLATFORM_ID)) &&
		(this._document.defaultView?.CSS.supports(ADVANCED_CURSOR_QUERY) ?? false);

	public readonly id = input<string | null>(null);
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly withHandle = input<boolean, unknown>(false, { transform: booleanAttribute });

	public readonly handleId = computed(() => this.id() ?? this._generatedId);
	protected readonly _inert = computed(() => this._group.inertHandles().includes(this));

	protected readonly _aria = computed(() => {
		this._group.currentLayout();
		return this._group.separatorAria(this);
	});

	protected readonly _controls = computed(() => {
		const aria = this._aria();
		if (aria === null) return null;
		const [first] = this._group.pivots(this);
		const panel = this._group.constraints()[first];
		return panel !== undefined && this._group.explicitPanelId(first) ? aria.valueControls : null;
	});

	protected readonly _separatorState = computed(() => this._group.separatorState(this));

	protected readonly _cursor = computed(() => {
		if (this._inert()) return null;
		const state = this._separatorState();
		return brnCursorStyle({
			state,
			groups: [{ orientation: this._group.orientation(), disableCursor: this._group.disableCursor() }],
			limit: this._group.cursorLimit(),
			advanced: this._advancedCursor,
		});
	});

	protected _pressed(event: PointerEvent): void {
		if (event.defaultPrevented) return;
		const commands = this._group.send({
			type: 'pointer-pressed',
			handle: this,
			pointerId: event.pointerId,
			button: event.button,
			position: this._group.position(event),
		});
		if (consumes(commands)) event.preventDefault();
	}

	protected _moved(event: PointerEvent): void {
		this._group.send({
			type: 'pointer-moved',
			handle: this,
			pointerId: event.pointerId,
			position: this._group.position(event),
			pivots: this._group.pivots(this),
		});
	}

	protected _released(event: PointerEvent): void {
		const commands = this._group.send({ type: 'pointer-released', handle: this, pointerId: event.pointerId });
		if (consumes(commands)) event.preventDefault();
	}

	protected _keydown(event: KeyboardEvent): void {
		if (event.defaultPrevented) return;
		const message = this._keyEvent(event);
		if (message !== null && consumes(this._group.send(message))) event.preventDefault();
	}

	protected _doubleClicked(event: MouseEvent): void {
		if (event.defaultPrevented) return;
		this._group.send({ type: 'handle-double-clicked', handle: this, pivots: this._group.pivots(this) });
	}

	private _keyEvent(event: KeyboardEvent): BrnResizableEvent<BrnResizablePanelRef, BrnResizableHandleRef> | null {
		if (event.key === CYCLE_KEY) {
			return { type: 'cycle-key-pressed', handle: this, direction: event.shiftKey ? 'backward' : 'forward' };
		}
		const key = resizeKey(event.key);
		return key === null ? null : { type: 'key-pressed', handle: this, key, pivots: this._group.pivots(this) };
	}
}
