import {
	ChangeDetectionStrategy,
	Component,
	computed,
	DestroyRef,
	inject,
	input,
	type OnChanges,
	type OnInit,
	type SimpleChanges,
} from '@angular/core';
import { BrnIds } from '@spartan-ng/brain/core';
import { BRN_FIELD_PART_HOST, brnFieldPart } from './brn-field-part';
import { BRN_FIELD, BRN_LABELABLE } from './brn-field-token';
import type { BrnFieldVerdict } from './model/brn-field-model';
import { brnFieldErrorMessages, brnFieldErrorShown, type BrnFieldMatch } from './model/brn-field-views';

const ID_PREFIX = 'brn-field-error';
const UNCHECKED: BrnFieldVerdict = { kind: 'unchecked' };
const NO_ERRORS: readonly string[] = [];

function matchOf(value: unknown): BrnFieldMatch {
	if (value === '' || value === true || value === 'true') return true;
	if (value === null || value === undefined || value === false || value === 'false') return false;
	return String(value);
}

@Component({
	selector: '[brnFieldError],brn-field-error',
	exportAs: 'brnFieldError',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		...BRN_FIELD_PART_HOST,
		'[id]': 'errorId()',
		'[hidden]': '!shown()',
	},
	template: `
		@if (shown()) {
			<ng-content>
				@if (messages().length > 1) {
					<ul>
						@for (message of messages(); track message) {
							<li>{{ message }}</li>
						}
					</ul>
				} @else {
					{{ messages()[0] }}
				}
			</ng-content>
		}
	`,
})
export class BrnFieldError implements OnChanges, OnInit {
	private readonly _field = inject(BRN_FIELD, { optional: true });
	private readonly _labelable = inject(BRN_LABELABLE, { optional: true });
	private readonly _generatedId = inject(BrnIds).next(ID_PREFIX);
	private readonly _part = brnFieldPart();
	protected readonly _teardown = inject(DestroyRef).onDestroy(() => {
		this._labelable?.send({ type: 'message-unregistered', id: this.errorId() });
	});

	public readonly id = input<string | null>(null);
	public readonly match = input<BrnFieldMatch, unknown>(false, { transform: matchOf });
	public readonly validator = input<BrnFieldMatch, unknown>(false, { transform: matchOf });
	public readonly forceShow = input<BrnFieldMatch, unknown>(false, { transform: matchOf });

	public readonly marks = this._part.marks;
	public readonly errorId = computed(() => this.id() ?? this._generatedId);
	public readonly effectiveMatch = computed<BrnFieldMatch>(() => {
		if (this.forceShow() === true || this.match() === true) return true;
		return this.match() === false ? this.validator() : this.match();
	});
	public readonly shown = computed(() =>
		brnFieldErrorShown(
			this._field?.validity() ?? UNCHECKED,
			this.effectiveMatch(),
			this._part.facts().disabled,
			this._field?.formErrors() ?? NO_ERRORS,
		),
	);
	public readonly messages = computed(() =>
		brnFieldErrorMessages(
			this._field?.validity() ?? UNCHECKED,
			this.effectiveMatch(),
			this._field?.formErrors() ?? NO_ERRORS,
		),
	);

	ngOnChanges(changes: SimpleChanges<BrnFieldError>): void {
		const id = changes.id;
		if (id !== undefined && !id.firstChange) {
			this._labelable?.send({ type: 'message-unregistered', id: id.previousValue ?? this._generatedId });
		}
		if (Object.values(changes).some((change) => !change.firstChange)) this._register();
	}

	ngOnInit(): void {
		this._register();
	}

	private _register(): void {
		this._labelable?.send({
			type: 'message-registered',
			message: { kind: 'error', id: this.errorId(), match: this.effectiveMatch() },
		});
	}
}
