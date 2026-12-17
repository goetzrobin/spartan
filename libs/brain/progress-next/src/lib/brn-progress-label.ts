import {
	computed,
	DestroyRef,
	Directive,
	ElementRef,
	inject,
	input,
	type OnChanges,
	type OnInit,
	type SimpleChanges,
} from '@angular/core';
import { BrnIds, brnOptional } from '@spartan-ng/brain/core';
import { injectBrnProgress } from './brn-progress-token';

const LABEL_TAG = 'LABEL';

@Directive({
	selector: 'brn-progress-label, [brnProgressLabel]',
	exportAs: 'brnProgressLabel',
	host: {
		role: 'presentation',
		'[id]': 'labelId()',
		'[attr.for]': '_onLabelElement ? _progress.progressId() : null',
		'[attr.data-indeterminate]': '_progress.attributes().indeterminate',
		'[attr.data-progressing]': '_progress.attributes().progressing',
		'[attr.data-complete]': '_progress.attributes().complete',
	},
})
export class BrnProgressLabel implements OnInit, OnChanges {
	protected readonly _progress = injectBrnProgress();
	protected readonly _onLabelElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement.tagName === LABEL_TAG;
	private readonly _generatedId = inject(BrnIds).next('brn-progress-label-');

	public readonly id = input<string | undefined, string | null | undefined>(undefined, { transform: brnOptional });
	public readonly labelId = computed(() => this.id() ?? this._generatedId);

	constructor() {
		inject(DestroyRef).onDestroy(() => {
			this._progress.send({ type: 'label-removed', labelId: this.labelId() });
		});
	}

	ngOnInit(): void {
		this._progress.send({ type: 'label-added', labelId: this.labelId() });
	}

	ngOnChanges(changes: SimpleChanges<BrnProgressLabel>): void {
		const id = changes.id;
		if (id === undefined || id.firstChange) return;
		this._progress.send({ type: 'label-id-changed', labelId: this.labelId() });
	}
}
