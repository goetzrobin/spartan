import {
	Directive,
	ElementRef,
	Injector,
	type OnDestroy,
	type OnInit,
	booleanAttribute,
	computed,
	inject,
	input,
	signal,
} from '@angular/core';
import type { BrnPointerType } from '@spartan-ng/brain/core';
import {
	BrnMenuState,
	type BrnMenuTriggerEntry,
	brnPointerInput,
	brnRegisterMenuTrigger,
} from '@spartan-ng/brain/menu-next';
import { BrnPopoverIds, type BrnPressAction, type BrnTriggerId } from '@spartan-ng/brain/popover-next';
import { BrnMenubar, type BrnMenubarEntry, type BrnMenubarInput } from './brn-menubar';
import { brnMenubarTriggerAction } from './model/brn-menubar-keys';

@Directive({
	selector: '[brnMenubarTrigger]',
	exportAs: 'brnMenubarTrigger',
	host: {
		role: 'menuitem',
		'[id]': 'triggerId()',
		'aria-haspopup': 'menu',
		'[attr.aria-expanded]': '_active()',
		'[attr.aria-controls]': '_active() ? _menu.popover.contentId() : null',
		'[attr.data-popup-open]': '_active() ? "" : null',
		'[attr.aria-disabled]': 'isDisabled() && !_native ? "true" : null',
		'[attr.disabled]': 'isDisabled() && _native ? "" : null',
		'[attr.data-disabled]': 'isDisabled() ? "" : null',
		'[attr.tabindex]': '_tabStop() ? "0" : "-1"',
		'(focus)': 'onFocus()',
		'(pointerdown)': 'onPointerDown($event)',
		'(pointerenter)': 'onPointerEnter($event)',
		'(click)': 'onClick($event)',
		'(keydown)': 'onKeyDown($event)',
	},
})
export class BrnMenubarTrigger implements OnInit, OnDestroy {
	public readonly id = input<string | undefined>(undefined);
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

	protected readonly _menu = inject(BrnMenuState);
	private readonly _menubar = inject(BrnMenubar);
	private readonly _element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _injector = inject(Injector);
	private readonly _generatedId = inject(BrnPopoverIds).next('menubar-trigger');
	private readonly _registered = signal<BrnTriggerId | null>(null);
	private _trigger: BrnMenuTriggerEntry | null = null;
	private _lastPointer: BrnPointerType = 'mouse';

	protected readonly _native = this._element instanceof HTMLButtonElement;
	public readonly isDisabled = computed(() => this.disabled() || this._menubar.disabled());
	public readonly triggerId = computed(() => this._registered() ?? this.id() ?? this._generatedId);
	protected readonly _active = computed(() => {
		const state = this._menu.popover.api.state();
		return state.kind === 'open' && state.owner.trigger === this._registered();
	});
	private readonly _entry: BrnMenubarEntry = {
		element: this._element,
		menu: this._menu,
		disabled: () => this.isDisabled(),
		open: (highlight, from) => {
			this._open(highlight, from);
		},
	};
	protected readonly _tabStop = computed(() => this._menubar.tabStop() === this._entry);
	private readonly _unregister = this._menubar.register(this._entry);

	constructor() {
		this._menu.directionSource = () => this._element;
		this._menu.keyFallback = (event) => {
			this._menubar.menuKey(this._entry, event);
		};
	}

	ngOnInit(): void {
		this._trigger = brnRegisterMenuTrigger(this._menu.popover, this._element, this.triggerId(), () =>
			this.isDisabled(),
		);
		this._registered.set(this._trigger.id);
	}

	ngOnDestroy(): void {
		this._trigger?.unregister();
		this._unregister();
	}

	protected onFocus(): void {
		this._menubar.setActive(this._entry);
	}

	protected onPointerDown(event: PointerEvent): void {
		this._lastPointer = brnPointerInput(event);
	}

	protected onPointerEnter(event: PointerEvent): void {
		if (event.pointerType === 'touch') return;
		this._menubar.switchTo(this._entry, 'mouse');
	}

	protected onClick(event: MouseEvent): void {
		if (event.detail === 0) this._press('keyboard', 'first', 'activate', event);
		else this._press(this._lastPointer, null, 'activate', event);
	}

	protected onKeyDown(event: KeyboardEvent): void {
		if (this.isDisabled() || event.target !== this._element) return;
		const action = brnMenubarTriggerAction(event.key, {
			orientation: this._menubar.orientation(),
			rtl: this._menubar.rtl(),
		});
		if (action === 'open-first' || action === 'open-last') {
			event.preventDefault();
			const move = action === 'open-first' ? 'first' : 'last';
			if (this._menu.popover.isOpen()) this._menu.move(move);
			else this._press('keyboard', move, 'list-navigation', event);
			return;
		}
		if (action !== null) {
			event.preventDefault();
			this._menubar.move(this._entry, action);
			return;
		}
		if (this._native || (event.key !== 'Enter' && event.key !== ' ')) return;
		event.preventDefault();
		this._press('keyboard', 'first', 'activate', event);
	}

	private _open(highlight: 'first' | 'last' | null, from: BrnMenubarInput): void {
		if (!this._menu.popover.isOpen()) this._press(from, highlight, 'switch', null);
	}

	private _press(
		from: BrnMenubarInput,
		highlight: 'first' | 'last' | null,
		action: BrnPressAction,
		cause: Event | null,
	): void {
		const trigger = this._registered();
		if (trigger === null || this.isDisabled()) return;
		this._menubar.setActive(this._entry);
		this._menu.highlightOnOpen(this._menu.popover.isOpen() ? null : highlight);
		this._menu.readDirection();
		this._menu.popover.send({ type: 'trigger-press', trigger, input: from, action }, cause);
		this._menu.highlightAfterRender(this._injector);
	}
}
