import {
	booleanAttribute,
	computed,
	DestroyRef,
	Directive,
	ElementRef,
	HOST_TAG_NAME,
	inject,
	input,
	type OnChanges,
	type SimpleChanges,
	untracked,
} from '@angular/core';
import { brnPaginationNativeLink } from './brn-pagination-focus';
import { BRN_PAGINATION, BRN_PAGINATION_CONTROL_ROLE } from './brn-pagination-token';
import { brnPaginationActivationKey, brnPaginationMark } from './model/brn-pagination-views';

const BUTTON_TAG = 'button';
const FOCUSABLE_INDEX = 0;
const SKIPPED_INDEX = -1;

@Directive({
	selector: '[brnPaginationControl]',
	exportAs: 'brnPaginationControl',
	host: {
		'[attr.tabindex]': '_tabIndex()',
		'[attr.disabled]': '_nativeDisabled()',
		'[attr.aria-disabled]': '_ariaDisabled()',
		'[attr.data-disabled]': '_disabledMark()',
		'(click)': '_clicked($event)',
		'(keydown)': '_keyPressed($event)',
	},
})
export class BrnPaginationControl implements OnChanges {
	private readonly _pagination = inject(BRN_PAGINATION);
	private readonly _role = inject(BRN_PAGINATION_CONTROL_ROLE, { self: true });
	private readonly _host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _native = inject(HOST_TAG_NAME) === BUTTON_TAG;
	protected readonly _teardown = inject(DestroyRef).onDestroy(() => {
		this._pagination.controlRemoved();
	});

	public readonly ownDisabled = input<boolean, unknown>(false, { alias: 'disabled', transform: booleanAttribute });

	public readonly disabled = computed(() => this.ownDisabled() || this._pagination.disabled() || this._role.blocked());
	protected readonly _tabIndex = computed(() => (this.disabled() ? SKIPPED_INDEX : FOCUSABLE_INDEX));
	protected readonly _nativeDisabled = computed(() => brnPaginationMark(this._native && this.disabled()));
	protected readonly _ariaDisabled = computed(() => (!this._native && this.disabled() ? 'true' : null));
	protected readonly _disabledMark = computed(() => brnPaginationMark(this.disabled()));

	ngOnChanges(changes: SimpleChanges<BrnPaginationControl>): void {
		if (changes.ownDisabled !== undefined && !changes.ownDisabled.firstChange) {
			this._pagination.controlDisabledChanged();
		}
	}

	protected _clicked(event: MouseEvent): void {
		this._role.activate(
			event,
			untracked(() => this.ownDisabled()),
		);
	}

	protected _keyPressed(event: KeyboardEvent): void {
		if (!brnPaginationActivationKey(event.key) || brnPaginationNativeLink(this._host)) return;
		event.preventDefault();
		event.stopPropagation();
		if (event.repeat) return;
		this._role.activate(
			event,
			untracked(() => this.ownDisabled()),
		);
	}
}
