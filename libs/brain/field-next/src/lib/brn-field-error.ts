import {
	afterNextRender,
	ChangeDetectionStrategy,
	ChangeDetectorRef,
	Component,
	computed,
	DestroyRef,
	ElementRef,
	inject,
	Injector,
	input,
	NgZone,
	type OnChanges,
	type OnInit,
	type SimpleChanges,
	untracked,
} from '@angular/core';
import { BrnIds, brnOptionalId, brnProgram, type BrnTimeEnded, BrnTimeExecutor } from '@spartan-ng/brain/core';
import { BRN_FIELD_PART_HOST, brnFieldPart } from './brn-field-part';
import {
	BRN_FIELD,
	BRN_FIELD_ITEM,
	BRN_LABELABLE,
	type BrnFieldDisplayWatcher,
	type BrnFieldWatcher,
} from './brn-field-token';
import {
	brnFieldErrorMatchOf,
	brnFieldErrorMessages,
	brnFieldErrorShown,
	type BrnFieldMatch,
} from './model/brn-field-errors';
import type { BrnFieldVerdict } from './model/brn-field-model';
import {
	BRN_FIELD_PRESENCE_INITIAL,
	type BrnFieldPresenceCommand,
	type BrnFieldPresenceEvent,
	brnFieldPresenceMessages,
	brnFieldPresencePhase,
	type BrnFieldPresenceResult,
	type BrnFieldPresenceState,
	nextBrnFieldPresenceState,
} from './model/brn-field-presence-model';

const ID_PREFIX = 'brn-field-error';
const UNCHECKED: BrnFieldVerdict = { kind: 'unchecked' };
const NO_ERRORS: readonly string[] = [];

type BrnFieldPresenceWait =
	| { readonly type: 'after-frame'; readonly token: number }
	| { readonly type: 'after-animations'; readonly element: HTMLElement | null; readonly token: number };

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
		'[hidden]': 'phase() === "hidden"',
		'[attr.data-starting-style]': 'phase() === "starting" ? "" : null',
		'[attr.data-ending-style]': 'phase() === "ending" ? "" : null',
	},
	template: `
		@if (phase() !== 'hidden') {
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
	private readonly _item = inject(BRN_FIELD_ITEM, { optional: true });
	private readonly _displayWatcher: BrnFieldDisplayWatcher = {
		displayChanged: () => {
			this._displayChanged();
		},
	};
	private readonly _itemWatcher: BrnFieldWatcher = {
		disabledChanged: () => {
			this._displayChanged();
		},
	};
	private readonly _labelable = inject(BRN_LABELABLE, { optional: true });
	private readonly _generatedId = inject(BrnIds).next(ID_PREFIX);
	private readonly _part = brnFieldPart();
	private readonly _element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _injector = inject(Injector);
	private readonly _changes = inject(ChangeDetectorRef);
	private readonly _destroyRef = inject(DestroyRef);
	private readonly _time = new BrnTimeExecutor<BrnFieldPresenceWait>({
		destroyRef: this._destroyRef,
		zone: inject(NgZone),
		finished: (ended: BrnTimeEnded<BrnFieldPresenceWait>) => {
			this._presence.send({
				type: ended.command === 'after-frame' ? 'frame-passed' : 'animations-finished',
				change: ended.token,
			});
			this._changes.markForCheck();
		},
	});
	private readonly _presence = brnProgram<
		BrnFieldPresenceState,
		BrnFieldPresenceEvent,
		BrnFieldPresenceCommand,
		BrnFieldPresenceResult
	>({
		initial: BRN_FIELD_PRESENCE_INITIAL,
		update: nextBrnFieldPresenceState,
		run: (command) => {
			this._run(command);
		},
	});
	protected readonly _teardown = this._destroyRef.onDestroy(() => {
		this._field?.unwatchDisplay(this._displayWatcher);
		this._item?.unwatch(this._itemWatcher);
		this._labelable?.send({ type: 'message-unregistered', id: this.errorId() });
		this._presence.send({ type: 'destroyed' });
	});

	public readonly id = input<string | undefined, string | null | undefined>(undefined, { transform: brnOptionalId });
	public readonly match = input<BrnFieldMatch, unknown>(false, { transform: matchOf });
	public readonly validator = input<BrnFieldMatch, unknown>(false, { transform: matchOf });
	public readonly forceShow = input<BrnFieldMatch, unknown>(false, { transform: matchOf });

	public readonly marks = this._part.marks;
	public readonly errorId = computed(() => this.id() ?? this._generatedId);
	public readonly effectiveMatch = computed<BrnFieldMatch>(() =>
		brnFieldErrorMatchOf(this.match(), this.validator(), this.forceShow()),
	);
	public readonly shown = computed(() =>
		brnFieldErrorShown(
			this._field?.validity() ?? UNCHECKED,
			this.effectiveMatch(),
			this._part.facts().disabled,
			this._field?.formErrors() ?? NO_ERRORS,
		),
	);
	private readonly _liveMessages = computed(() =>
		brnFieldErrorMessages(
			this._field?.validity() ?? UNCHECKED,
			this.effectiveMatch(),
			this._field?.formErrors() ?? NO_ERRORS,
		),
	);
	public readonly phase = computed(() => brnFieldPresencePhase(this._presence.state()));
	public readonly messages = computed(() => brnFieldPresenceMessages(this._presence.state()));

	ngOnChanges(changes: SimpleChanges<BrnFieldError>): void {
		const id = changes.id;
		if (id !== undefined && !id.firstChange) {
			this._labelable?.send({ type: 'message-unregistered', id: id.previousValue ?? this._generatedId });
		}
		if (!Object.values(changes).some((change) => !change.firstChange)) return;
		this._displayChanged();
	}

	ngOnInit(): void {
		this._displayChanged();
		this._field?.watchDisplay(this._displayWatcher);
		this._item?.watch(this._itemWatcher);
	}

	private _displayChanged(): void {
		const shown = untracked(this.shown);
		this._presence.send({ type: 'display-changed', shown, messages: untracked(this._liveMessages) });
		this._labelable?.send({ type: 'message-registered', message: { kind: 'error', id: this.errorId(), shown } });
	}

	private _run(command: BrnFieldPresenceCommand): void {
		if (this._destroyRef.destroyed) return;
		switch (command.type) {
			case 'await-frame': {
				afterNextRender(
					{
						write: () => {
							this._time.run({ type: 'after-frame', token: command.change });
						},
					},
					{ injector: this._injector },
				);
				return;
			}
			case 'await-animations': {
				afterNextRender(
					{
						mixedReadWrite: () => {
							if (this._element.getAnimations().length > 0) {
								this._time.run({ type: 'after-animations', element: this._element, token: command.change });
								return;
							}
							this._presence.send({ type: 'animations-finished', change: command.change });
							this._changes.markForCheck();
						},
					},
					{ injector: this._injector },
				);
				return;
			}
		}
	}
}
