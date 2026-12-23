import {
	Directive,
	ElementRef,
	HostAttributeToken,
	type OnDestroy,
	type OnInit,
	booleanAttribute,
	computed,
	inject,
	input,
} from '@angular/core';
import { type BrnPointerType, type BrnPressInput, brnPointerTypeOf } from '@spartan-ng/brain/core';
import { BrnPopoverIds, type BrnTriggerId, type BrnTriggerPress, toBrnTriggerId } from '@spartan-ng/brain/popover-next';
import { BrnNavigationMenu, brnNavigationMenuParent } from './brn-navigation-menu';
import { BrnNavigationMenuItem, injectBrnNavigationMenuPanel } from './brn-navigation-menu-item';
import { brnNavigationMenuTabbables } from './brn-navigation-menu-placement';
import { brnNavigationMenuOpenKey } from './model/brn-navigation-menu-keys';

@Directive({
	selector: '[brnNavigationMenuTrigger]',
	exportAs: 'brnNavigationMenuTrigger',
	host: {
		'[id]': 'triggerId()',
		'[attr.aria-expanded]': '_active()',
		'[attr.aria-controls]': '_active() ? _menu.popover.contentId() : null',
		'[attr.data-popup-open]': '_active() ? "" : null',
		'[attr.aria-disabled]': 'disabled() && !_native ? "true" : null',
		'[attr.disabled]': 'disabled() && _native ? "" : null',
		'[attr.data-disabled]': 'disabled() ? "" : null',
		'[attr.role]': '_native ? null : "button"',
		'[attr.type]': '_native ? _type : null',
		'[attr.tabindex]': '_native ? null : disabled() ? "-1" : "0"',
		'(pointerdown)': 'onPointerDown($event)',
		'(pointerenter)': 'onPointerEnter($event)',
		'(pointermove)': 'onPointerMove($event)',
		'(pointerleave)': 'onPointerLeave($event)',
		'(click)': 'onClick($event)',
		'(keydown)': 'onKeyDown($event)',
	},
})
export class BrnNavigationMenuTrigger implements OnInit, OnDestroy {
	public readonly id = input<string | undefined>(undefined);
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

	private readonly _item = brnNavigationMenuParent(
		inject(BrnNavigationMenuItem, { optional: true }),
		'brnNavigationMenuTrigger',
		'brnNavigationMenuItem',
	);
	protected readonly _menu = inject(BrnNavigationMenu);
	private readonly _element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _generatedId = inject(BrnPopoverIds).next('navigation-menu-trigger');
	private _lastPointer: BrnPointerType = 'mouse';
	private _unregister: (() => void) | null = null;
	private readonly _leaveStops = this._menu.root().registry.registerStop({
		element: this._element,
		menu: this._menu,
		item: this._item.ref,
		place: 'list',
		panel: injectBrnNavigationMenuPanel(),
		disabled: () => this.disabled(),
	});

	protected readonly _native = this._element instanceof HTMLButtonElement;
	protected readonly _type = inject(new HostAttributeToken('type'), { optional: true }) ?? 'button';
	public readonly triggerId = computed(() => this._item.trigger() ?? this.id() ?? this._generatedId);
	protected readonly _active = computed(() => this._item.isActive());

	ngOnInit(): void {
		const trigger = toBrnTriggerId(this.triggerId());
		this._unregister = this._menu.popover.owner().registerTrigger(trigger, {
			element: this._element,
			disabled: () => this.disabled(),
			payload: () => undefined,
			closeDelay: () => this._menu.settings.closeDelay(),
			press: (): BrnTriggerPress => 'toggles',
		}).unregister;
		this._item.trigger.set(trigger);
	}

	ngOnDestroy(): void {
		const trigger = this._item.trigger();
		if (trigger !== null) this._menu.pointerLock.triggerRemoved(trigger);
		this._unregister?.();
		this._leaveStops();
		this._item.trigger.set(null);
	}

	protected onPointerDown(event: PointerEvent): void {
		this._menu.pointerLock.triggerPressed();
		this._lastPointer = brnPointerTypeOf(event);
	}

	protected onPointerEnter(event: PointerEvent): void {
		const trigger = this._usable();
		if (trigger === null || event.pointerType !== 'mouse') return;
		this._menu.popover.hover.triggerEntered(trigger, this._menu.settings.delay(), 'hover', false);
		this._menu.pointerLock.pointerOnTrigger(trigger, this._element);
	}

	protected onPointerMove(event: PointerEvent): void {
		const trigger = this._usable();
		if (trigger === null || event.pointerType !== 'mouse') return;
		this._menu.popover.hover.triggerMoved(trigger, this._menu.settings.delay());
		this._menu.pointerLock.pointerOnTrigger(trigger, this._element);
	}

	protected onPointerLeave(event: PointerEvent): void {
		if (event.pointerType !== 'mouse') return;
		this._menu.popover.hover.triggerLeft(toBrnTriggerId(this.triggerId()), this._element, event);
	}

	protected onClick(event: MouseEvent): void {
		this._press(event.detail === 0 ? 'keyboard' : this._lastPointer, event);
	}

	protected onKeyDown(event: KeyboardEvent): void {
		if (this.disabled()) return;
		if (event.key === 'Tab') {
			if (this._menu.level === 'root') this._tab(event);
			else this._nestedTab(event);
			return;
		}
		const rtl = getComputedStyle(this._element).direction === 'rtl';
		if (
			this._menu.level === 'root' &&
			brnNavigationMenuOpenKey(event.key, { orientation: this._menu.settings.orientation(), rtl })
		) {
			event.preventDefault();
			event.stopPropagation();
			if (this._active()) this._panelEntry()?.focus();
			else this._press('keyboard', event);
			return;
		}
		if (this._native || (event.key !== 'Enter' && event.key !== ' ')) return;
		event.preventDefault();
		this._press('keyboard', event);
	}

	private _tab(event: KeyboardEvent): void {
		const state = this._menu.popover.api.state();
		if (!this._active()) {
			this._nestedTab(event);
			return;
		}
		if (state.kind !== 'open') return;
		if (state.mode.kind === 'hovering' && !this._inline()) return;
		if (!event.shiftKey) {
			this._focusOn(this._panelEntry(), event);
			return;
		}
		event.preventDefault();
		this._menu.popover.send({ type: 'focus-guard', guard: 'before-trigger' });
	}

	private _nestedTab(event: KeyboardEvent): void {
		const into = this._active() && !event.shiftKey;
		const target = into ? this._panelEntry() : this._menu.tabTarget(this._element, event.shiftKey);
		this._focusOn(target, event);
		if (target === null && !into && !event.shiftKey) this._passInlinePanel();
	}

	private _inline(): boolean {
		return this._menu.popover.parts.positioner() === null;
	}

	private _passInlinePanel(): void {
		const area = this._menu.popover.parts.hoverArea();
		if (area === null || !this._inline() || !this._menu.isOpen()) return;
		const inside = brnNavigationMenuTabbables(this._menu.element);
		const next = inside[inside.indexOf(this._element) + 1];
		if (next !== undefined && area.contains(next)) brnNavigationMenuTabbables(area).at(-1)?.focus();
	}

	private _panelEntry(): HTMLElement | null {
		const parts = this._menu.popover.parts;
		const area = parts.hoverArea();
		const first = area === null ? null : (brnNavigationMenuTabbables(area)[0] ?? parts.content());
		return this._menu.tabTarget(this._element, false) ?? first;
	}

	private _focusOn(target: HTMLElement | null, event: KeyboardEvent): void {
		if (target === null) return;
		event.preventDefault();
		target.focus();
	}

	private _usable(): BrnTriggerId | null {
		return this.disabled() ? null : this._item.trigger();
	}

	private _press(input: BrnPressInput, cause: Event): void {
		const trigger = this._usable();
		if (trigger !== null)
			this._menu.popover.send(
				{ type: 'trigger-press', trigger, input, action: 'activate', release: 'consumed' },
				cause,
			);
	}
}
