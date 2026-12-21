import {
	Directive,
	ElementRef,
	type OnChanges,
	type OnInit,
	type SimpleChanges,
	TemplateRef,
	ViewContainerRef,
	booleanAttribute,
	computed,
	forwardRef,
	inject,
	input,
	untracked,
} from '@angular/core';
import { BRN_INITIAL_INDICATOR_PRESENCE, type BrnIndicatorSurface } from '@spartan-ng/brain/core';
import { BrnMenuCheckboxItem, BrnMenuRadioItem } from './brn-menu-checks';
import {
	BRN_MENU_INDICATOR_PRESENCE,
	type BrnMenuIndicatorPresenceRef,
	brnMenuIndicatorPresence,
} from './brn-menu-indicator-owner';

function injectSlot(keepMounted: () => boolean): BrnIndicatorSurface {
	return {
		kind: 'slot',
		template: inject<TemplateRef<unknown>>(TemplateRef),
		container: inject(ViewContainerRef),
		keepMounted,
	};
}

function injectHost(): BrnIndicatorSurface {
	return { kind: 'host', element: inject<ElementRef<HTMLElement>>(ElementRef).nativeElement };
}

@Directive({
	selector: 'ng-template[brnMenuCheckboxItemIndicatorPresence]',
	exportAs: 'brnMenuCheckboxItemIndicatorPresence',
	providers: [
		{ provide: BRN_MENU_INDICATOR_PRESENCE, useExisting: forwardRef(() => BrnMenuCheckboxItemIndicatorPresence) },
	],
})
export class BrnMenuCheckboxItemIndicatorPresence implements BrnMenuIndicatorPresenceRef, OnChanges, OnInit {
	private readonly _item = inject(BrnMenuCheckboxItem);
	private readonly _presence = brnMenuIndicatorPresence(
		this._item.indicators,
		this._item.checked,
		injectSlot(() => this.keepMounted()),
	);

	public readonly keepMounted = input<boolean, unknown>(false, {
		alias: 'brnMenuCheckboxItemIndicatorPresenceKeepMounted',
		transform: booleanAttribute,
	});
	public readonly state = this._presence.state;

	ngOnInit(): void {
		this._presence.attached(untracked(this._item.checked));
	}

	ngOnChanges(changes: SimpleChanges<BrnMenuCheckboxItemIndicatorPresence>): void {
		if (changes.keepMounted === undefined || changes.keepMounted.firstChange) return;
		this._presence.keepMountedChanged();
	}
}

@Directive({
	selector: '[brnMenuCheckboxItemIndicator]',
	exportAs: 'brnMenuCheckboxItemIndicator',
	host: {
		'aria-hidden': 'true',
		'[attr.hidden]': '_state().kind === "hidden" ? "" : null',
		'[attr.data-starting-style]': '_state().kind === "starting" ? "" : null',
		'[attr.data-ending-style]': '_state().kind === "ending" ? "" : null',
		'[attr.data-checked]': '_item.checked() ? "" : null',
		'[attr.data-unchecked]': '_item.checked() ? null : ""',
		'[attr.data-disabled]': '_item.disabled() ? "" : null',
		'[attr.data-highlighted]': '_item.highlighted() ? "" : null',
	},
})
export class BrnMenuCheckboxItemIndicator implements OnInit {
	protected readonly _item = inject(BrnMenuCheckboxItem);
	private readonly _outer = inject(BRN_MENU_INDICATOR_PRESENCE, { optional: true });
	private readonly _own =
		this._outer === null ? brnMenuIndicatorPresence(this._item.indicators, this._item.checked, injectHost()) : null;
	protected readonly _state = computed(() => (this._outer ?? this._own)?.state() ?? BRN_INITIAL_INDICATOR_PRESENCE);

	ngOnInit(): void {
		this._own?.attached(untracked(this._item.checked));
	}
}

@Directive({
	selector: 'ng-template[brnMenuRadioItemIndicatorPresence]',
	exportAs: 'brnMenuRadioItemIndicatorPresence',
	providers: [
		{ provide: BRN_MENU_INDICATOR_PRESENCE, useExisting: forwardRef(() => BrnMenuRadioItemIndicatorPresence) },
	],
})
export class BrnMenuRadioItemIndicatorPresence implements BrnMenuIndicatorPresenceRef, OnChanges, OnInit {
	private readonly _item = inject(BrnMenuRadioItem);
	private readonly _presence = brnMenuIndicatorPresence(
		this._item.indicators,
		this._item.checked,
		injectSlot(() => this.keepMounted()),
	);

	public readonly keepMounted = input<boolean, unknown>(false, {
		alias: 'brnMenuRadioItemIndicatorPresenceKeepMounted',
		transform: booleanAttribute,
	});
	public readonly state = this._presence.state;

	ngOnInit(): void {
		this._presence.attached(untracked(this._item.checked));
	}

	ngOnChanges(changes: SimpleChanges<BrnMenuRadioItemIndicatorPresence>): void {
		if (changes.keepMounted === undefined || changes.keepMounted.firstChange) return;
		this._presence.keepMountedChanged();
	}
}

@Directive({
	selector: '[brnMenuRadioItemIndicator]',
	exportAs: 'brnMenuRadioItemIndicator',
	host: {
		'aria-hidden': 'true',
		'[attr.hidden]': '_state().kind === "hidden" ? "" : null',
		'[attr.data-starting-style]': '_state().kind === "starting" ? "" : null',
		'[attr.data-ending-style]': '_state().kind === "ending" ? "" : null',
		'[attr.data-checked]': '_item.checked() ? "" : null',
		'[attr.data-unchecked]': '_item.checked() ? null : ""',
		'[attr.data-disabled]': '_item.disabled() ? "" : null',
		'[attr.data-highlighted]': '_item.highlighted() ? "" : null',
	},
})
export class BrnMenuRadioItemIndicator implements OnInit {
	protected readonly _item = inject(BrnMenuRadioItem);
	private readonly _outer = inject(BRN_MENU_INDICATOR_PRESENCE, { optional: true });
	private readonly _own =
		this._outer === null ? brnMenuIndicatorPresence(this._item.indicators, this._item.checked, injectHost()) : null;
	protected readonly _state = computed(() => (this._outer ?? this._own)?.state() ?? BRN_INITIAL_INDICATOR_PRESENCE);

	ngOnInit(): void {
		this._own?.attached(untracked(this._item.checked));
	}
}
