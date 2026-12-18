import {
	DestroyRef,
	Directive,
	ElementRef,
	HostAttributeToken,
	type OnInit,
	booleanAttribute,
	computed,
	inject,
	input,
} from '@angular/core';
import { type BrnPointerType } from '@spartan-ng/brain/core';
import {
	BrnPopover,
	BrnPopoverIds,
	type BrnTriggerId,
	type BrnTriggerPress,
	brnTabbables,
	toBrnTriggerId,
} from '@spartan-ng/brain/popover-next';
import { BrnNavigationMenu, brnNavigationMenuParent } from './brn-navigation-menu';
import { BrnNavigationMenuItem, injectBrnNavigationMenuPanel } from './brn-navigation-menu-item';
import { brnNavigationMenuOpenKey } from './model/brn-navigation-menu-keys';

function pointerOf(event: PointerEvent): BrnPointerType {
	if (event.pointerType === 'touch') return 'touch';
	return event.pointerType === 'pen' ? 'pen' : 'mouse';
}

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
export class BrnNavigationMenuTrigger implements OnInit {
	public readonly id = input<string | undefined>(undefined);
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

	private readonly _item = brnNavigationMenuParent(
		inject(BrnNavigationMenuItem, { optional: true }),
		'brnNavigationMenuTrigger',
		'brnNavigationMenuItem',
	);
	protected readonly _menu = inject(BrnNavigationMenu);
	private readonly _popover = inject(BrnPopover);
	private readonly _destroyRef = inject(DestroyRef);
	private readonly _element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _generatedId = inject(BrnPopoverIds).next('navigation-menu-trigger');

	protected readonly _native = this._element instanceof HTMLButtonElement;
	protected readonly _type = inject(new HostAttributeToken('type'), { optional: true }) ?? 'button';
	public readonly triggerId = computed(() => this._item.trigger() ?? this.id() ?? this._generatedId);
	protected readonly _active = computed(() => this._item.isActive());

	constructor() {
		this._destroyRef.onDestroy(
			this._menu.root().registry.registerStop({
				element: this._element,
				menu: this._menu,
				item: this._item.ref,
				place: 'list',
				panel: injectBrnNavigationMenuPanel(),
				disabled: () => this.disabled(),
			}),
		);
	}

	ngOnInit(): void {
		const trigger = toBrnTriggerId(this.triggerId());
		const unregister = this._menu.popover.owner().registerTrigger(trigger, {
			element: this._element,
			disabled: () => this.disabled(),
			payload: () => undefined,
			closeDelay: () => this._menu.settings.closeDelay(),
			press: (): BrnTriggerPress => 'toggles',
		}).unregister;
		this._item.send({ type: 'trigger-attached', trigger });
		this._destroyRef.onDestroy(() => {
			this._menu.pointerLock.triggerRemoved(trigger);
			unregister();
			this._item.send({ type: 'trigger-detached', trigger });
		});
	}

	protected onPointerDown(event: PointerEvent): void {
		this._menu.pointerLock.triggerPressed();
		this._item.send({ type: 'trigger-pointer-down', pointer: pointerOf(event) });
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
		this._press(event.detail === 0 ? 'keyboard' : this._item.pointer(), event);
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
			if (this._active()) this._enterPanel();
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
		if (state.mode.kind === 'hovering') return;
		event.preventDefault();
		if (event.shiftKey) this._popover.send({ type: 'focus-guard', guard: 'before-trigger' });
		else this._enterPanel();
	}

	private _enterPanel(): void {
		const content = this._menu.popover.parts.content();
		const first = content === null ? null : (brnTabbables(content)[0] ?? content);
		(this._menu.tabTarget(this._element, false) ?? first)?.focus();
	}

	private _nestedTab(event: KeyboardEvent): void {
		const target = this._menu.tabTarget(this._element, event.shiftKey);
		if (target === null) return;
		event.preventDefault();
		target.focus();
	}

	private _usable(): BrnTriggerId | null {
		return this.disabled() ? null : this._item.trigger();
	}

	private _press(input: BrnPointerType | 'keyboard', cause: Event): void {
		const trigger = this._usable();
		if (trigger !== null) this._popover.send({ type: 'trigger-press', trigger, input, action: 'activate' }, cause);
	}
}
