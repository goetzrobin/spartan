import {
	booleanAttribute,
	computed,
	Directive,
	ElementRef,
	forwardRef,
	inject,
	input,
	type OnChanges,
	type OnInit,
	type SimpleChanges,
	TemplateRef,
	ViewContainerRef,
} from '@angular/core';
import { BrnSelectItem } from './brn-select-item';
import { brnSelectItemIndicatorProgram } from './brn-select-item-indicator-program';
import {
	BRN_SELECT_ITEM_INDICATOR_LISTENER,
	BRN_SELECT_ITEM_INDICATOR_PRESENCE,
	type BrnSelectItemIndicatorListener,
	type BrnSelectItemIndicatorPresenceRef,
} from './brn-select-item-indicator-token';
import { brnSelectIndicatorEnding, brnSelectIndicatorStarting } from './model/brn-select-indicator-steps';

@Directive({
	selector: 'ng-template[brnSelectItemIndicatorPresence]',
	exportAs: 'brnSelectItemIndicatorPresence',
	providers: [
		{
			provide: BRN_SELECT_ITEM_INDICATOR_PRESENCE,
			useExisting: forwardRef(() => BrnSelectItemIndicatorPresence),
		},
		{
			provide: BRN_SELECT_ITEM_INDICATOR_LISTENER,
			useExisting: forwardRef(() => BrnSelectItemIndicatorPresence),
		},
	],
})
export class BrnSelectItemIndicatorPresence
	implements BrnSelectItemIndicatorPresenceRef, BrnSelectItemIndicatorListener, OnChanges, OnInit
{
	private readonly _program = brnSelectItemIndicatorProgram(
		{ template: inject<TemplateRef<unknown>>(TemplateRef), container: inject(ViewContainerRef) },
		null,
	);

	public readonly keepMounted = input<boolean, unknown>(false, {
		alias: 'brnSelectItemIndicatorPresenceKeepMounted',
		transform: booleanAttribute,
	});

	public readonly state = this._program.state;

	ngOnInit(): void {
		this._program.send({ type: 'attached', shown: this._program.selected(), keepMounted: this.keepMounted() });
	}

	ngOnChanges(changes: SimpleChanges<BrnSelectItemIndicatorPresence>): void {
		if (changes.keepMounted === undefined || changes.keepMounted.firstChange) return;
		this._program.send({ type: 'keep-mounted-input-changed', keepMounted: this.keepMounted() });
	}

	public displayChanged(): void {
		this._program.displayChanged();
	}
}

@Directive({
	selector: '[brnSelectItemIndicator]',
	exportAs: 'brnSelectItemIndicator',
	providers: [{ provide: BRN_SELECT_ITEM_INDICATOR_LISTENER, useExisting: forwardRef(() => BrnSelectItemIndicator) }],
	host: {
		'aria-hidden': 'true',
		'[attr.hidden]': '_hidden() ? "" : null',
		'[attr.data-selected]': '_item.selected() ? "" : null',
		'[attr.data-starting-style]': '_starting() ? "" : null',
		'[attr.data-ending-style]': '_ending() ? "" : null',
	},
})
export class BrnSelectItemIndicator implements BrnSelectItemIndicatorListener, OnInit {
	protected readonly _item = inject(BrnSelectItem);
	private readonly _presence = inject(BRN_SELECT_ITEM_INDICATOR_PRESENCE, { optional: true });
	private readonly _own =
		this._presence === null
			? brnSelectItemIndicatorProgram(null, inject<ElementRef<HTMLElement>>(ElementRef).nativeElement)
			: null;
	private readonly _state = this._presence?.state ?? this._own?.state ?? null;

	protected readonly _hidden = computed(() => this._presence === null && !this._item.selected());
	protected readonly _starting = computed(() => this._state !== null && brnSelectIndicatorStarting(this._state()));
	protected readonly _ending = computed(() => this._state !== null && brnSelectIndicatorEnding(this._state()));

	ngOnInit(): void {
		this._own?.send({ type: 'attached', shown: this._own.selected(), keepMounted: true });
	}

	public displayChanged(): void {
		this._own?.displayChanged();
	}
}
