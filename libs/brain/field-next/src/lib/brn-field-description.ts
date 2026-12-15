import {
	computed,
	DestroyRef,
	Directive,
	inject,
	input,
	type OnChanges,
	type OnInit,
	type SimpleChanges,
} from '@angular/core';
import { BrnIds, brnOptionalId } from '@spartan-ng/brain/core';
import { BRN_FIELD_PART_HOST, brnFieldPart } from './brn-field-part';
import { BRN_LABELABLE } from './brn-field-token';

const ID_PREFIX = 'brn-field-description';

@Directive({
	selector: '[brnFieldDescription]',
	exportAs: 'brnFieldDescription',
	host: {
		...BRN_FIELD_PART_HOST,
		'[id]': 'descriptionId()',
	},
})
export class BrnFieldDescription implements OnChanges, OnInit {
	private readonly _labelable = inject(BRN_LABELABLE, { optional: true });
	private readonly _generatedId = inject(BrnIds).next(ID_PREFIX);
	private readonly _part = brnFieldPart();
	protected readonly _teardown = inject(DestroyRef).onDestroy(() => {
		this._labelable?.send({ type: 'message-unregistered', id: this.descriptionId() });
	});

	public readonly id = input<string | undefined, string | null | undefined>(undefined, { transform: brnOptionalId });

	public readonly marks = this._part.marks;
	public readonly descriptionId = computed(() => this.id() ?? this._generatedId);

	ngOnChanges(changes: SimpleChanges<BrnFieldDescription>): void {
		const id = changes.id;
		if (id === undefined || id.firstChange) return;
		this._labelable?.send({ type: 'message-unregistered', id: id.previousValue ?? this._generatedId });
		this._register();
	}

	ngOnInit(): void {
		this._register();
	}

	private _register(): void {
		this._labelable?.send({
			type: 'message-registered',
			message: { kind: 'description', id: this.descriptionId() },
		});
	}
}
