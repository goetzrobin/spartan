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
import { type BrnMs, brnDefaultButtonType } from '@spartan-ng/brain/core';
import { BrnMenuStore } from '@spartan-ng/brain/menu-next';
import {
	BrnPopover,
	BrnPopoverIds,
	BrnPopoverTriggerCell,
	type BrnPressAction,
	type BrnTriggerPress,
	brnDecisionOpens,
	toBrnTriggerId,
} from '@spartan-ng/brain/popover-next';
import { BrnMenubar, type BrnMenubarEntry, type BrnMenubarInput } from './brn-menubar';
import { brnMenubarCooldown, brnMenubarCooldownInput, injectBrnMenubarConfig } from './brn-menubar-config';
import { brnMenubarTriggerAction } from './model/brn-menubar-keys';

@Directive({
	selector: '[brnMenubarTrigger]',
	exportAs: 'brnMenubarTrigger',
	host: {
		role: 'menuitem',
		'[id]': 'triggerId()',
		'aria-haspopup': 'menu',
		'[attr.aria-expanded]': '_active()',
		'[attr.aria-controls]': '_active() ? _menu.controlledId() : null',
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
	public readonly cooldown = input<BrnMs | undefined, unknown>(undefined, { transform: brnMenubarCooldownInput });

	private readonly _config = injectBrnMenubarConfig();
	protected readonly _menu = inject(BrnMenuStore);
	protected readonly _popover = inject(BrnPopover);
	private readonly _menubar = inject(BrnMenubar);
	private readonly _element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _generatedId = inject(BrnPopoverIds).next('menubar-trigger');
	private readonly _cell = new BrnPopoverTriggerCell({
		element: this._element,
		disabled: () => this.isDisabled(),
		payload: () => undefined,
		closeDelay: () => 0,
		press: (): BrnTriggerPress => 'toggles',
		ownerRenamed: () => undefined,
	});
	private readonly _registered = this._cell.id;

	protected readonly _native = this._element instanceof HTMLButtonElement;
	public readonly isDisabled = computed(() => this.disabled() || this._menubar.disabled());
	public readonly cooldownMs = computed(() => this.cooldown() ?? brnMenubarCooldown(this._config.cooldown));
	public readonly triggerId = computed(() => this._registered() ?? this.id() ?? this._generatedId);
	protected readonly _active = computed(() => {
		const state = this._popover.api.state();
		return state.kind === 'open' && state.owner.trigger === this._registered();
	});
	private readonly _entry: BrnMenubarEntry = {
		element: this._element,
		menu: this._menu,
		disabled: () => this.isDisabled(),
		cooldown: () => this.cooldownMs(),
		open: (highlight, from) => {
			this._open(highlight, from);
		},
	};
	protected readonly _tabStop = computed(() => this._menubar.tabStop() === this._entry);

	constructor() {
		brnDefaultButtonType();
	}

	ngOnInit(): void {
		this._menubar.send({ type: 'trigger-registered', entry: this._entry });
		this._cell.register(this._popover.owner(), toBrnTriggerId(this.triggerId()));
	}

	ngOnDestroy(): void {
		this._cell.unregister();
		this._menubar.send({ type: 'trigger-removed', entry: this._entry });
	}

	protected onFocus(): void {
		this._menubar.send({ type: 'trigger-focused', entry: this._entry });
	}

	protected onPointerDown(event: PointerEvent): void {
		this._cell.pointerDown(event);
	}

	protected onPointerEnter(event: PointerEvent): void {
		if (event.pointerType === 'touch') return;
		this._menubar.switchTo(this._entry, 'mouse');
	}

	protected onClick(event: MouseEvent): void {
		if (event.detail === 0) this._press('keyboard', 'first', 'activate', event);
		else this._press(this._cell.lastInput(), null, 'activate', event);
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
			if (this._popover.isOpen()) this._menu.send({ type: 'key-moved', move, entries: this._menu.entries() }, event);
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
		if (!this._popover.isOpen()) this._press(from, highlight, 'switch', null);
	}

	private _press(
		from: BrnMenubarInput,
		highlight: 'first' | 'last' | null,
		action: BrnPressAction,
		cause: Event | null,
	): void {
		const trigger = this._registered();
		if (trigger === null || this.isDisabled()) return;
		this._menubar.send({ type: 'trigger-pressed', entry: this._entry });
		const before = this._popover.api.state();
		const decision = this._popover.send(
			{ type: 'trigger-press', trigger, input: from, action, release: 'consumed' },
			cause,
		);
		if (!brnDecisionOpens(before, decision)) return;
		this._menu.send({ type: 'opening', highlight: highlight ?? 'none' });
	}
}
