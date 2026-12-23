import {
	afterNextRender,
	booleanAttribute,
	computed,
	DestroyRef,
	Directive,
	ElementRef,
	HOST_TAG_NAME,
	inject,
	Injector,
	input,
	type OnChanges,
	type SimpleChanges,
	untracked,
} from '@angular/core';
import { brnDefaultButtonType } from '@spartan-ng/brain/core';
import { brnPaginationNativeLink } from './brn-pagination-focus';
import { BRN_PAGINATION, BRN_PAGINATION_CONTROL_ROLE, type BrnPaginationControlHandle } from './brn-pagination-token';
import {
	brnPaginationActivationKey,
	brnPaginationControlDisabled,
	brnPaginationMark,
} from './model/brn-pagination-views';

const BUTTON_TAG = 'button';
const LINK_TAG = 'a';
const ENTER = 'Enter';
const FOCUSABLE_INDEX = 0;
const SKIPPED_INDEX = -1;

function roleOf(tag: string): 'button' | 'link' | null {
	if (tag === BUTTON_TAG) return null;
	return tag === LINK_TAG ? 'link' : 'button';
}

@Directive({
	selector: '[brnPaginationControl]',
	exportAs: 'brnPaginationControl',
	host: {
		'[attr.role]': '_role',
		'[attr.tabindex]': '_tabIndex()',
		'[attr.disabled]': '_nativeDisabled()',
		'[attr.aria-disabled]': '_ariaDisabled()',
		'[attr.data-disabled]': '_disabledMark()',
		'(click)': '_clicked($event)',
		'(keydown)': '_keyPressed($event)',
		'(focus)': '_focused()',
		'(blur)': '_blurred($event)',
	},
})
export class BrnPaginationControl implements BrnPaginationControlHandle, OnChanges {
	private readonly _pagination = inject(BRN_PAGINATION);
	private readonly _controlRole = inject(BRN_PAGINATION_CONTROL_ROLE, { self: true });
	private readonly _injector = inject(Injector);
	private readonly _tag = inject(HOST_TAG_NAME);
	private readonly _native = this._tag === BUTTON_TAG;
	protected readonly _role = roleOf(this._tag);
	protected readonly _teardown = inject(DestroyRef).onDestroy(() => {
		this._pagination.controlRemoved(this);
	});

	public readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	public readonly ownDisabled = input<boolean, unknown>(false, { alias: 'disabled', transform: booleanAttribute });

	public readonly disabled = computed(() =>
		brnPaginationControlDisabled(this.ownDisabled(), this._pagination.disabled(), this._controlRole.blocked()),
	);
	public readonly selected = this._controlRole.selected;
	protected readonly _tabIndex = computed(() => (this.disabled() ? SKIPPED_INDEX : FOCUSABLE_INDEX));
	protected readonly _nativeDisabled = computed(() => brnPaginationMark(this._native && this.disabled()));
	protected readonly _ariaDisabled = computed(() => (!this._native && this.disabled() ? 'true' : null));
	protected readonly _disabledMark = computed(() => brnPaginationMark(this.disabled()));

	constructor() {
		brnDefaultButtonType();
		this._pagination.controlAdded(this);
	}

	ngOnChanges(changes: SimpleChanges<BrnPaginationControl>): void {
		if (changes.ownDisabled !== undefined && !changes.ownDisabled.firstChange) {
			this._pagination.controlDisabledChanged();
		}
	}

	protected _clicked(event: MouseEvent): void {
		if (untracked(() => this.disabled())) event.preventDefault();
		this._activate(event);
	}

	protected _keyPressed(event: KeyboardEvent): void {
		if (!brnPaginationActivationKey(event.key)) return;
		if (brnPaginationNativeLink(this.element)) {
			if (event.key === ENTER && untracked(() => this.disabled())) event.preventDefault();
			return;
		}
		event.preventDefault();
		event.stopPropagation();
		if (event.repeat) return;
		this._activate(event);
	}

	protected _focused(): void {
		this._pagination.focusEntered(this);
	}

	protected _blurred(event: FocusEvent): void {
		if (event.relatedTarget !== null) return;
		afterNextRender(
			() => {
				if (this.element.isConnected && !untracked(() => this.disabled())) this._pagination.focusBlurred(this);
			},
			{ injector: this._injector },
		);
	}

	private _activate(event: Event): void {
		this._controlRole.activate(
			event,
			untracked(() => this.ownDisabled()),
		);
	}
}
