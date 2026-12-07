import {
	Directive,
	ElementRef,
	type OnDestroy,
	type OnInit,
	booleanAttribute,
	computed,
	inject,
	input,
} from '@angular/core';
import { BrnPopoverIds, type BrnTriggerId, toBrnTriggerId } from '@spartan-ng/brain/popover-next';
import { BrnNavigationMenu, type BrnNavigationMenuStop, brnNavigationMenuParent } from './brn-navigation-menu';
import { BrnNavigationMenuItem } from './brn-navigation-menu-item';
import { brnNavigationMenuOpenKey } from './model/brn-navigation-menu-keys';

type PointerInput = 'mouse' | 'touch' | 'pen';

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
	private _lastPointer: PointerInput = 'mouse';
	private _unregister: (() => void) | null = null;
	private readonly _leaveStops = this._menu.root().registerStop({
		element: this._element,
		disabled: () => this.disabled(),
	});

	protected readonly _native = this._element instanceof HTMLButtonElement;
	public readonly triggerId = computed(() => this._item.trigger() ?? this.id() ?? this._generatedId);
	protected readonly _active = computed(() => this._item.isActive());

	ngOnInit(): void {
		const trigger = toBrnTriggerId(this.triggerId());
		this._unregister = this._menu.popover.owner().registerTrigger(trigger, {
			element: this._element,
			disabled: () => this.disabled(),
			payload: () => undefined,
		});
		this._item.trigger.set(trigger);
	}

	ngOnDestroy(): void {
		this._unregister?.();
		this._leaveStops();
		this._item.trigger.set(null);
	}

	protected onPointerDown(event: PointerEvent): void {
		if (event.pointerType === 'touch') this._lastPointer = 'touch';
		else this._lastPointer = event.pointerType === 'pen' ? 'pen' : 'mouse';
	}

	protected onPointerEnter(event: PointerEvent): void {
		const trigger = this._usable();
		if (trigger === null || event.pointerType !== 'mouse') return;
		this._menu.popover.hover.triggerEntered(trigger, this._menu.delay(), this._menu.closeDelay());
	}

	protected onPointerMove(event: PointerEvent): void {
		const trigger = this._usable();
		if (trigger === null || event.pointerType !== 'mouse') return;
		this._menu.popover.hover.triggerMoved(trigger, this._menu.delay());
	}

	protected onPointerLeave(event: PointerEvent): void {
		if (event.pointerType === 'mouse') this._menu.popover.hover.triggerLeft(this._element, event);
	}

	protected onClick(event: MouseEvent): void {
		this._press(event.detail === 0 ? 'keyboard' : this._lastPointer);
	}

	protected onKeyDown(event: KeyboardEvent): void {
		if (this.disabled()) return;
		if (event.key === 'Tab') {
			if (this._menu.parent === null) this._tab(event);
			else this._nestedTab(event);
			return;
		}
		const rtl = getComputedStyle(this._element).direction === 'rtl';
		if (
			this._menu.parent === null &&
			brnNavigationMenuOpenKey(event.key, { orientation: this._menu.orientation(), rtl })
		) {
			event.preventDefault();
			event.stopPropagation();
			if (this._active()) this._menu.popover.send({ type: 'focus-guard', guard: 'after-trigger' });
			else this._press('keyboard');
			return;
		}
		if (this._native || (event.key !== 'Enter' && event.key !== ' ')) return;
		event.preventDefault();
		this._press('keyboard');
	}

	private _tab(event: KeyboardEvent): void {
		const state = this._menu.popover.api.state();
		if (!this._active() || state.kind !== 'open') return;
		if (state.mode.kind === 'hovering') return;
		event.preventDefault();
		this._menu.popover.send({ type: 'focus-guard', guard: event.shiftKey ? 'before-trigger' : 'after-trigger' });
	}

	private _nestedTab(event: KeyboardEvent): void {
		const viewport = this._menu.inlineViewport();
		if (viewport === null) return;
		const inside = this._menu.tabStopsWithin(viewport);
		const forward = this._active() ? inside[0] : undefined;
		const target = event.shiftKey ? this._afterActive(viewport, inside) : forward;
		if (target === undefined) return;
		event.preventDefault();
		target.element.focus();
	}

	private _afterActive(
		viewport: HTMLElement,
		inside: readonly BrnNavigationMenuStop[],
	): BrnNavigationMenuStop | undefined {
		const active = this._menu.active()?.element;
		if (active === undefined) return undefined;
		const triggers = this._menu
			.tabStopsWithin(this._menu.popover.element)
			.filter((stop) => !viewport.contains(stop.element));
		const previous = triggers[triggers.findIndex((stop) => stop.element === this._element) - 1];
		return previous !== undefined && active.contains(previous.element) ? inside.at(-1) : undefined;
	}

	private _usable(): BrnTriggerId | null {
		return this.disabled() ? null : this._item.trigger();
	}

	private _press(input: PointerInput | 'keyboard'): void {
		const trigger = this._usable();
		if (trigger !== null) this._menu.popover.send({ type: 'trigger-press', trigger, input });
	}
}
