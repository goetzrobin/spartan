import { Directive, ElementRef, type OnDestroy, type OnInit, computed, inject, input } from '@angular/core';
import { BrnPopover } from './brn-popover';
import { BrnPopoverIds } from './brn-popover-ids';
import { brnPopoverLabelledBy } from './model/brn-popover-derived';

@Directive({
	selector: '[brnPopoverContent]',
	exportAs: 'brnPopoverContent',
	host: {
		role: 'dialog',
		tabindex: '-1',
		'[id]': '_popover.contentId',
		'[attr.aria-labelledby]': '_labelledBy()',
		'[attr.aria-describedby]': '_popover.parts.descriptionId()',
		'[attr.aria-modal]': '_popover.modal() === true ? "true" : null',
		'[attr.data-open]': '_popover.isOpen() ? "" : null',
		'[attr.data-closed]': '_popover.isOpen() ? null : ""',
	},
})
export class BrnPopoverContent implements OnDestroy {
	protected readonly _popover = inject(BrnPopover);
	private readonly _unregister = this._popover.parts.registerContent(
		inject<ElementRef<HTMLElement>>(ElementRef).nativeElement,
	);

	protected readonly _labelledBy = computed(() =>
		brnPopoverLabelledBy(this._popover.api.state(), this._popover.parts.titleId()),
	);

	ngOnDestroy(): void {
		this._unregister();
	}
}

@Directive({
	selector: '[brnPopoverClose]',
	exportAs: 'brnPopoverClose',
	host: { '(click)': 'close()' },
})
export class BrnPopoverClose implements OnInit, OnDestroy {
	private readonly _popover = inject(BrnPopover);
	private _unregister: (() => void) | null = null;

	ngOnInit(): void {
		this._unregister = this._popover.parts.registerClose();
	}

	ngOnDestroy(): void {
		this._unregister?.();
	}

	protected close(): void {
		this._popover.send({ type: 'close-press' });
	}
}

@Directive({
	selector: '[brnPopoverTitle]',
	exportAs: 'brnPopoverTitle',
	host: { '[id]': 'titleId()' },
})
export class BrnPopoverTitle implements OnInit, OnDestroy {
	public readonly id = input<string | undefined>(undefined);

	private readonly _popover = inject(BrnPopover);
	private readonly _generatedId = inject(BrnPopoverIds).next('title');
	private _unregister: (() => void) | null = null;

	public readonly titleId = computed(() => this.id() ?? this._generatedId);

	ngOnInit(): void {
		this._unregister = this._popover.parts.registerTitle(this.titleId());
	}

	ngOnDestroy(): void {
		this._unregister?.();
	}
}

@Directive({
	selector: '[brnPopoverDescription]',
	exportAs: 'brnPopoverDescription',
	host: { '[id]': 'descriptionId()' },
})
export class BrnPopoverDescription implements OnInit, OnDestroy {
	public readonly id = input<string | undefined>(undefined);

	private readonly _popover = inject(BrnPopover);
	private readonly _generatedId = inject(BrnPopoverIds).next('description');
	private _unregister: (() => void) | null = null;

	public readonly descriptionId = computed(() => this.id() ?? this._generatedId);

	ngOnInit(): void {
		this._unregister = this._popover.parts.registerDescription(this.descriptionId());
	}

	ngOnDestroy(): void {
		this._unregister?.();
	}
}
