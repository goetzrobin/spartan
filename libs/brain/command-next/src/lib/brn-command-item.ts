import {
	afterNextRender,
	booleanAttribute,
	computed,
	DestroyRef,
	Directive,
	ElementRef,
	forwardRef,
	inject,
	input,
	type OnChanges,
	type OnInit,
	output,
	type SimpleChanges,
	untracked,
} from '@angular/core';
import { BrnIds, brnOptional, type BrnPointerType, type BrnUnset } from '@spartan-ng/brain/core';
import { brnCommandTextOf } from './brn-command-dom';
import type { BrnCommandSelectDetails } from './brn-command-runner';
import {
	BRN_COMMAND_GROUP,
	BRN_COMMAND_ITEM,
	type BrnCommandItemEntry,
	type BrnCommandItemRef,
	injectBrnCommand,
} from './brn-command-token';
import type { BrnCommandSelectReason } from './model/brn-command-model';

const NO_KEYWORDS: readonly string[] = [];

function pointerTypeOf(event: PointerEvent): BrnPointerType {
	return event.pointerType === 'touch' || event.pointerType === 'pen' ? event.pointerType : 'mouse';
}

@Directive({
	selector: '[brnCommandItem]',
	exportAs: 'brnCommandItem',
	providers: [{ provide: BRN_COMMAND_ITEM, useExisting: forwardRef(() => BrnCommandItem) }],
	host: {
		role: 'option',
		tabindex: '-1',
		'[id]': 'domId()',
		'[hidden]': '!_command.visible(key)',
		'[attr.aria-selected]': '_highlighted()',
		'[attr.aria-disabled]': '_disabled() ? "true" : null',
		'[attr.data-selected]': '_highlighted() ? "true" : null',
		'[attr.data-disabled]': '_disabled() ? "true" : null',
		'[attr.data-value]': '_command.textOf(key)',
		'(click)': '_command.itemPressed(key)',
		'(pointermove)': '_command.itemHovered(key, _pointerTypeOf($event))',
	},
})
export class BrnCommandItem implements BrnCommandItemRef, OnChanges, OnInit {
	protected readonly _command = injectBrnCommand('brnCommandItem');
	private readonly _group = inject(BRN_COMMAND_GROUP, { optional: true });
	public readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	public readonly key = inject(BrnIds).next('brn-command-item-');

	public readonly id = input<string | undefined, BrnUnset<string>>(undefined, { transform: brnOptional });
	public readonly value = input<string | undefined, BrnUnset<string>>(undefined, { transform: brnOptional });
	public readonly keywords = input<readonly string[], BrnUnset<readonly string[]>>(NO_KEYWORDS, {
		transform: (keywords) => keywords ?? NO_KEYWORDS,
	});
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly forceMount = input<boolean, unknown>(false, { transform: booleanAttribute });

	public readonly selected = output();
	public readonly selectedDetails = output<BrnCommandSelectDetails>();

	public readonly domId = computed(() => this.id() ?? this.key);
	protected readonly _highlighted = computed(() => this._command.highlighted(this.key));
	protected readonly _disabled = computed(() => this.disabled() || this._command.disabled());
	protected readonly _pointerTypeOf = pointerTypeOf;

	protected readonly _teardown = inject(DestroyRef).onDestroy(() => {
		this._command.itemRemoved(this.key);
	});

	constructor() {
		afterNextRender(() => {
			if (untracked(this.value) === undefined) this._command.itemChanged(this._entry());
			this._command.itemsRendered();
		});
	}

	public ngOnInit(): void {
		this._command.itemRegistered(this._entry());
	}

	public ngOnChanges(changes: SimpleChanges): void {
		const first = Object.values(changes).every((change) => change.firstChange);
		if (!first) this._command.itemChanged(this._entry());
	}

	public reportSelected(value: string, reason: BrnCommandSelectReason): void {
		this.selected.emit();
		this.selectedDetails.emit({ value, reason });
	}

	private _entry(): BrnCommandItemEntry {
		return untracked(() => ({
			key: this.key,
			text: this.value() ?? brnCommandTextOf(this.element),
			keywords: this.keywords(),
			group: this._group?.key ?? null,
			disabled: this.disabled(),
			retained: this.forceMount(),
		}));
	}
}
