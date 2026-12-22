import { afterNextRender, computed, inject, Injectable, Injector, type Provider, untracked } from '@angular/core';
import {
	brnCalendarIsoDay,
	type BrnCalendarOwner,
	brnCalendarUnavailable,
	type BrnCalendarValue,
} from '@spartan-ng/brain/calendar-next';
import {
	BRN_NO_REGISTRATIONS,
	type BrnDecision,
	BrnIds,
	brnProgram,
	type BrnProgramOutcome,
	brnRegistered,
	type BrnRegistrations,
	type BrnRegistrationsEvent,
	nextBrnRegistrations,
} from '@spartan-ng/brain/core';
import { injectDateAdapter } from '@spartan-ng/brain/date-time';
import { BRN_LABELABLE } from '@spartan-ng/brain/field-next';
import {
	BRN_FORM_CONTROL,
	BRN_FORM_CONTROL_OWN,
	type BrnFormControlChangeReason,
	type BrnFormControlGovernor,
	type BrnFormControlRef,
	type BrnFormControlSettle,
} from '@spartan-ng/brain/form-control-next';
import {
	type BrnAnchor,
	BrnPopover,
	type BrnPopoverAnchorSource,
	type BrnPopoverAnnouncement,
} from '@spartan-ng/brain/popover-next';
import { BRN_DATE_PICKER_OPTIONS, type BrnDatePickerOptions } from './brn-date-picker-options';
import { brnRunDatePickerCommand } from './brn-date-picker-runner';
import {
	brnDatePickerLocked,
	brnDatePickerText,
	brnDatePickerTextRejected,
} from './model/brn-date-picker-text-derived';
import {
	BRN_DATE_PICKER_TEXT_INITIAL,
	type BrnDatePickerParsed,
	type BrnDatePickerTextCommand,
	type BrnDatePickerTextContext,
	type BrnDatePickerTextEvent,
	type BrnDatePickerTextState,
} from './model/brn-date-picker-text-model';
import { nextBrnDatePickerText } from './model/brn-date-picker-text-steps';

export type BrnDatePickerCalendarOwner<D> = BrnCalendarOwner<D> & BrnFormControlGovernor<BrnCalendarValue<D>>;

export type BrnDatePickerTriggerRole = 'the-control' | 'beside-the-field';

function brnDatePickerParts<Part>() {
	return brnProgram<BrnRegistrations<Part>, BrnRegistrationsEvent<Part>, never, null>({
		initial: BRN_NO_REGISTRATIONS,
		update: nextBrnRegistrations,
		run: () => undefined,
	});
}

@Injectable()
export class BrnDatePickerStore<D> implements BrnFormControlGovernor<D | null>, BrnPopoverAnchorSource {
	public readonly popover = inject(BrnPopover);
	public readonly control = inject(BRN_FORM_CONTROL) as BrnFormControlRef<D | null>;
	private readonly _options = inject(BRN_DATE_PICKER_OPTIONS) as BrnDatePickerOptions<D>;
	private readonly _dates = injectDateAdapter<D>();
	private readonly _injector = inject(Injector);
	private readonly _labelable = inject(BRN_LABELABLE, { optional: true });
	private readonly _labelSource = inject(BrnIds).next('brn-date-picker-label-target-');
	private readonly _inputs = brnDatePickerParts<HTMLInputElement>();
	private readonly _anchors = brnDatePickerParts<HTMLElement>();
	private readonly _values = brnDatePickerParts<string>();
	private readonly _program = brnProgram<
		BrnDatePickerTextState,
		BrnDatePickerTextEvent<D, Event>,
		BrnDatePickerTextCommand<D, Event>,
		BrnDecision
	>({
		initial: BRN_DATE_PICKER_TEXT_INITIAL,
		update: (state, event) => nextBrnDatePickerText(state, event, untracked(this._context)),
		run: (command) => {
			brnRunDatePickerCommand(command, {
				popover: this.popover,
				propose: this.control.propose,
				send: (event) => {
					this.send(event);
				},
				awaitOwner: () => {
					this._awaitOwner();
				},
				focusInput: () => {
					brnRegistered(untracked(this._inputs.state)).at(-1)?.focus();
				},
			});
		},
	});
	private readonly _context = computed<BrnDatePickerTextContext<D>>(() => {
		const limits = {
			dates: this._dates,
			min: this._options.min() ?? null,
			max: this._options.max() ?? null,
			navStart: null,
			navEnd: null,
			dateDisabled: this._options.dateDisabled() ?? false,
			dateHidden: false,
		};
		return {
			value: this.control.value(),
			outOfRange: this._options.outOfRange(),
			disabled: this.control.disabled(),
			readOnly: this.control.readonly(),
			openOnClick: this._options.openOnClick(),
			closeOnSelect: this._options.closeOnSelect(),
			parse: (text) => this._parsed(text),
			inRange: (date) => !brnCalendarUnavailable(limits, date),
			displayText: this._options.displayFormat(),
			editText: this._options.editFormat(),
		};
	});

	public readonly state = this._program.state;
	public readonly text = computed(() => brnDatePickerText(this.state(), this._context()));
	public readonly displayText = computed(() => brnDatePickerText(BRN_DATE_PICKER_TEXT_INITIAL, this._context()));
	public readonly placeholder = computed(() => this.control.value() === null);
	public readonly valueIds = computed(() => brnRegistered(this._values.state()));
	public readonly triggerRole = computed<BrnDatePickerTriggerRole>(() =>
		brnRegistered(this._inputs.state()).length > 0 ? 'beside-the-field' : 'the-control',
	);
	public readonly locked = computed(() => brnDatePickerLocked(this._context()));
	public readonly rejected = computed(() => brnDatePickerTextRejected(this.state()));
	public readonly submission = computed(() => {
		const value = this.control.value();
		return value === null ? '' : brnCalendarIsoDay(this._dates, value);
	});
	public readonly governance = computed(() => BRN_FORM_CONTROL_OWN);

	public readonly calendar: BrnDatePickerCalendarOwner<D> = {
		mode: () => 'single',
		min: () => this._options.min(),
		max: () => this._options.max(),
		dateDisabled: () => this._options.dateDisabled(),
		disabled: this.control.disabled,
		readOnly: this.control.readonly,
		governance: computed(() => ({ kind: 'governed', value: this.control.value(), locked: this.locked() })),
		propose: (value, _reason, cause, settle) => {
			this.send({ type: 'date-picked', value: value as D | null, cause, settle });
		},
		valueChanged: () => undefined,
		disabledChanged: () => undefined,
	};

	constructor() {
		this.popover.behavior.use({
			announces: () => true,
			announced: (announcement) => {
				this._announced(announcement);
			},
		});
	}

	public send(event: BrnDatePickerTextEvent<D, Event>): BrnProgramOutcome<BrnDecision> {
		return this._program.send(event);
	}

	public registerInput(input: HTMLInputElement): () => void {
		this._inputs.send({ type: 'registered', item: input });
		return () => {
			this._inputs.send({ type: 'unregistered', item: input });
		};
	}

	public registerAnchor(anchor: HTMLElement): () => void {
		this._anchors.send({ type: 'registered', item: anchor });
		return () => {
			this._anchors.send({ type: 'unregistered', item: anchor });
		};
	}

	public registerValue(id: string): () => void {
		this._values.send({ type: 'registered', item: id });
		return () => {
			this._values.send({ type: 'unregistered', item: id });
		};
	}

	public labelTargets(id: string): void {
		this._labelable?.send({ type: 'control-id-registered', source: this._labelSource, id });
	}

	public labelTargetGone(): void {
		this._labelable?.send({ type: 'control-id-unregistered', source: this._labelSource });
	}

	public positioningAnchor(): BrnAnchor | null {
		return brnRegistered(this._anchors.state()).at(-1) ?? null;
	}

	public propose(
		_value: D | null,
		_reason: BrnFormControlChangeReason,
		_cause: Event,
		settle: BrnFormControlSettle,
	): void {
		settle(false);
	}

	public valueChanged(): void {
		this.send({ type: 'value-changed' });
	}

	public disabledChanged(): undefined {
		return undefined;
	}

	private _parsed(text: string): BrnDatePickerParsed<D> {
		if (text === '') return { kind: 'empty' };
		const value = this._options.parse()(text) ?? null;
		return value === null || Number.isNaN(this._dates.getTime(value)) ? { kind: 'invalid' } : { kind: 'parsed', value };
	}

	private _awaitOwner(): void {
		afterNextRender(
			() => {
				this.send({ type: 'render-passed' });
			},
			{ injector: this._injector },
		);
	}

	private _announced(announcement: BrnPopoverAnnouncement): void {
		switch (announcement.type) {
			case 'announce-opened': {
				this.control.popupChanged({ type: 'popup-opened' });
				return;
			}
			case 'announce-closed': {
				this.control.popupChanged({ type: 'popup-closed', reason: announcement.reason });
				return;
			}
			case 'announce-hidden':
			case 'announce-positioned': {
				return;
			}
		}
	}
}

export function provideBrnDatePickerStore<D>(options: () => BrnDatePickerOptions<D>): Provider[] {
	return [{ provide: BRN_DATE_PICKER_OPTIONS, useFactory: options }, BrnDatePickerStore];
}
