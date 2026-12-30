import {
	Directive,
	ElementRef,
	type OnChanges,
	type OnDestroy,
	type OnInit,
	type SimpleChanges,
	computed,
	inject,
	input,
} from '@angular/core';
import { BrnIds, type BrnUnset, brnOptional } from '@spartan-ng/brain/core';
import { injectBrnSelectStore } from './brn-select-parent';

@Directive({
	selector: '[brnSelectList]',
	exportAs: 'brnSelectList',
	host: {
		role: 'listbox',
		'[id]': 'listId()',
		'[style.position]': '"relative"',
		'[style.max-height]': '_select.aligned() ? "100%" : null',
		'[style.scrollbar-width]': '_select.hidesListScrollbar() ? "none" : null',
		'[attr.aria-multiselectable]': '_select.multiple() ? "true" : null',
		'[attr.aria-readonly]': '_select.control.readonly() ? "true" : null',
		'(scroll)': 'onScroll()',
	},
})
export class BrnSelectList implements OnInit, OnChanges, OnDestroy {
	public readonly id = input<string | undefined, BrnUnset<string>>(undefined, { transform: brnOptional });

	protected readonly _select = injectBrnSelectStore('brnSelectList');
	public readonly element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _generatedId = inject(BrnIds).next('brn-select-list-');

	public readonly listId = computed(() => this.id() ?? this._generatedId);

	ngOnInit(): void {
		this._select.send({ type: 'list-added', ref: this, id: this.listId() });
	}

	ngOnChanges(changes: SimpleChanges<BrnSelectList>): void {
		if (changes.id?.firstChange === false) this._select.send({ type: 'list-renamed', ref: this, id: this.listId() });
	}

	ngOnDestroy(): void {
		this._select.send({ type: 'list-removed', ref: this });
	}

	protected onScroll(): void {
		this._select.scrolled({ kind: 'list', ref: this });
	}
}
