import {
	Directive,
	ElementRef,
	HostAttributeToken,
	type OnChanges,
	type OnDestroy,
	type OnInit,
	type SimpleChanges,
	booleanAttribute,
	computed,
	inject,
	input,
} from '@angular/core';
import { type BrnMs, type BrnNativeButtonType, brnMs, brnPx, brnTextDirectionOf } from '@spartan-ng/brain/core';
import { brnModifiersOf } from '@spartan-ng/brain/core/pure';
import {
	BrnOverlayTree,
	BrnPopoverIds,
	BrnPopoverTriggerCell,
	type BrnPressAction,
	type BrnPressInput,
	type BrnTriggerId,
	type BrnTriggerPress,
	brnDecisionOpens,
	brnMsInput,
	brnPhysicalSide,
	brnPressInput,
	toBrnTriggerId,
} from '@spartan-ng/brain/popover-next';
import type { BrnMenuHandle } from './brn-menu-handle';
import { BrnMenuStore } from './brn-menu-store';
import type { BrnMenuPending } from './model/brn-menu-model';
import { brnMenuRelayedKey, brnMenuTriggerOpenEdge, brnMenuVirtualPress } from './model/brn-menu-navigation';
import { brnPointNearBox } from './model/brn-menu-safe-polygon';

const ORPHAN_TRIGGER =
	'BrnMenu: brnMenuTrigger must be placed inside an element with brnMenu, or given a handle. ' +
	'A trigger opens the menu of its parent or of its handle. ' +
	'Fix: wrap it in an element with `brnMenu`, or set its `handle`.';

const TRIGGER_HANDLE_CHANGED =
	"BrnMenu: a trigger's handle cannot change once it is set. " +
	'The trigger stays registered with the menu of its first handle. ' +
	'Fix: set `handle` once, and render a new trigger for another handle.';

export function brnMenuPressInput(event: PointerEvent): BrnPressInput {
	return brnMenuVirtualPress(event) ? 'keyboard' : brnPressInput(event);
}

@Directive({
	selector: '[brnMenuTrigger]',
	exportAs: 'brnMenuTrigger',
	host: {
		'[id]': 'triggerId()',
		'[attr.aria-haspopup]': '_hasPopup()',
		'[attr.aria-expanded]': '_active()',
		'[attr.aria-controls]': '_active() ? _controls() : null',
		'[attr.data-popup-open]': '_active() ? "" : null',
		'[attr.data-pressed]': '_active() ? "" : null',
		'[attr.aria-disabled]': '_disabled() && !_native ? "true" : null',
		'[attr.disabled]': '_disabled() && _native ? "" : null',
		'[attr.data-disabled]': '_disabled() ? "" : null',
		'[attr.role]': '_native ? null : "button"',
		'[attr.type]': '_native ? type() : null',
		'[attr.tabindex]': '_native ? null : _disabled() ? "-1" : "0"',
		'(pointerdown)': 'onPointerDown($event)',
		'(pointerenter)': 'onPointerEnter($event)',
		'(pointermove)': 'onPointerMove($event)',
		'(pointerleave)': 'onPointerLeave($event)',
		'(click)': 'onClick($event)',
		'(keydown)': 'onKeyDown($event)',
		'(document:mouseup)': 'onDocumentMouseUp($event)',
	},
})
export class BrnMenuTrigger<Payload = unknown> implements OnChanges, OnInit, OnDestroy {
	public readonly id = input<string | undefined>(undefined);
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly type = input<BrnNativeButtonType>('button');
	public readonly openOnHover = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly delay = input<BrnMs, unknown>(brnMs(100), { transform: brnMsInput('delay', 100) });
	public readonly closeDelay = input<BrnMs, unknown>(brnMs(0), { transform: brnMsInput('closeDelay', 0) });
	public readonly handle = input<BrnMenuHandle<Payload> | undefined>(undefined);
	public readonly payload = input<Payload | undefined>(undefined);

	private readonly _parent = inject(BrnMenuStore, { optional: true });
	private readonly _menu = computed(() => {
		const handle = this.handle();
		return handle === undefined ? this._parent : handle.store();
	});
	private readonly _popover = computed(() => this._menu()?.popover ?? null);
	private readonly _ownHasPopup = inject(new HostAttributeToken('aria-haspopup'), { optional: true });
	protected readonly _hasPopup = computed(
		() => this._ownHasPopup ?? ((this._menu()?.filter ?? null) === null ? 'menu' : 'dialog'),
	);
	protected readonly _controls = computed(() => this._menu()?.controlledId() ?? null);
	private readonly _element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _generatedId = inject(BrnPopoverIds).next('menu-trigger');
	private readonly _requestedId = computed(() => toBrnTriggerId(this.id() ?? this._generatedId));
	private readonly _tree = inject(BrnOverlayTree);
	private readonly _cell = new BrnPopoverTriggerCell<Payload>({
		element: this._element,
		disabled: () => this._disabled(),
		payload: () => this.payload(),
		closeDelay: () => this.closeDelay(),
		press: (): BrnTriggerPress => 'toggles',
	});

	protected readonly _native = this._element instanceof HTMLButtonElement;
	protected readonly _disabled = computed(() => this.disabled() || (this._menu()?.disabled() ?? false));
	public readonly triggerId = computed(() => this._cell.id() ?? this._requestedId());
	protected readonly _active = computed(() => {
		const state = this._popover()?.api.state();
		return state?.kind === 'open' && state.owner.trigger === this._cell.id();
	});

	ngOnChanges(changes: SimpleChanges<BrnMenuTrigger<Payload>>): void {
		if (changes.handle !== undefined && !changes.handle.firstChange) throw new Error(TRIGGER_HANDLE_CHANGED);
		if (changes.payload !== undefined && !changes.payload.firstChange) this._cell.payloadChanged();
		if (changes.id === undefined || changes.id.firstChange) return;
		this._cell.rename(this._requestedId());
	}

	ngOnInit(): void {
		const owner = this.handle()?.popover ?? this._parent?.popover.owner();
		if (owner === undefined) throw new Error(ORPHAN_TRIGGER);
		this._cell.register(owner, this._requestedId());
	}

	ngOnDestroy(): void {
		this._cell.unregister();
	}

	protected onDocumentMouseUp(event: MouseEvent): void {
		if (!this._active()) return;
		if (this._releasedInside(event)) this._popover()?.send({ type: 'press-released-inside' }, event);
		else this._popover()?.send({ type: 'press-released-outside' }, event);
	}

	private _releasedInside(event: MouseEvent): boolean {
		const [target] = event.composedPath();
		const content = this._menu()?.content() ?? null;
		if (target instanceof Node && this._element.contains(target)) return true;
		if (target instanceof Node && content !== null && this._tree.within(content, target)) return true;
		return brnPointNearBox({ x: event.clientX, y: event.clientY }, this._element.getBoundingClientRect(), brnPx(0));
	}

	protected onPointerDown(event: PointerEvent): void {
		this._cell.pressedWith(brnMenuPressInput(event));
	}

	protected onPointerEnter(event: PointerEvent): void {
		const trigger = this._hoverable(event);
		if (trigger !== null) this._popover()?.hover.triggerEntered(trigger, this.delay(), 'hover', false);
	}

	protected onPointerMove(event: PointerEvent): void {
		const trigger = this._hoverable(event);
		if (trigger !== null) this._popover()?.hover.triggerMoved(trigger, this.delay());
	}

	protected onPointerLeave(event: PointerEvent): void {
		const trigger = this._hoverable(event);
		if (trigger !== null) this._popover()?.hover.triggerLeft(trigger, this._element, event);
	}

	private _hoverable(event: PointerEvent): BrnTriggerId | null {
		if (!this.openOnHover() || this._disabled() || event.pointerType === 'touch') return null;
		return this._cell.id();
	}

	protected onClick(event: MouseEvent): void {
		const input = event.detail === 0 ? 'keyboard' : this._cell.lastInput();
		this._press(input, input === 'keyboard' ? 'first' : 'none', 'activate', event);
	}

	protected onKeyDown(event: KeyboardEvent): void {
		const menu = this._menu();
		if (this._disabled() || menu === null || this._relayed(menu, event)) return;
		const rtl = brnTextDirectionOf(this._element) === 'rtl';
		const edge = brnMenuTriggerOpenEdge(event.key, {
			orientation: menu.filter === null || menu.popover.isOpen() ? menu.orientation() : 'vertical',
			side: brnPhysicalSide(menu.popover.api.settings.side(), rtl),
			rtl,
		});
		if (edge !== null) {
			event.preventDefault();
			if (menu.popover.isOpen()) menu.send({ type: 'key-moved', move: edge, entries: menu.entries() }, event);
			else this._press('keyboard', edge, 'list-navigation', event);
			return;
		}
		if (this._native || (event.key !== 'Enter' && event.key !== ' ')) return;
		event.preventDefault();
		this._press('keyboard', 'first', 'activate', event);
	}

	private _relayed(menu: BrnMenuStore, event: KeyboardEvent): boolean {
		const input = menu.input();
		if (input === null || !menu.popover.isOpen()) return false;
		const relayed = brnMenuRelayedKey(event.key, brnModifiersOf(event));
		if (relayed === null || event.defaultPrevented) return event.defaultPrevented;
		if (relayed === 'nowhere') return true;
		menu.send({ type: 'input-focus-asked' }, event);
		if (relayed === 'to-input') input.press(event);
		return true;
	}

	private _press(input: BrnPressInput, highlight: BrnMenuPending, action: BrnPressAction, cause: Event): void {
		const trigger = this._cell.id();
		const menu = this._menu();
		const popover = this._popover();
		if (trigger === null || menu === null || popover === null || this._disabled()) return;
		const before = popover.api.state();
		const decision = popover.send({ type: 'trigger-press', trigger, input, action, release: 'consumed' }, cause);
		if (!brnDecisionOpens(before, decision)) return;
		menu.send({ type: 'opening', highlight });
	}
}
