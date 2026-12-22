import { afterNextRender, computed, inject, Injectable, Injector, type Provider, untracked } from '@angular/core';
import {
	brnCalendarIsoDay,
	brnCalendarReachOf,
	brnCalendarSupports,
	brnCalendarUnavailable,
} from '@spartan-ng/brain/calendar-next';
import { BrnIds, brnProgram, type BrnProgramOutcome, brnRegistered } from '@spartan-ng/brain/core';
import { injectDateAdapter } from '@spartan-ng/brain/date-time';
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
	brnDragOutsidePress,
	BrnPopover,
	type BrnPopoverAnchorSource,
	type BrnPopoverAnnouncement,
} from '@spartan-ng/brain/popover-next';
import { BRN_DATE_PICKER_DEFAULTS } from './brn-date-picker-config';
import { BRN_DATE_PICKER_OPTIONS, type BrnDatePickerOptions } from './brn-date-picker-options';
import { brnRunDatePickerCommand } from './brn-date-picker-runner';
import {
	BRN_DATE_PICKER_NO_PARTS,
	type BrnDatePickerPart,
	type BrnDatePickerPartsEvent,
	type BrnDatePickerPartsState,
	nextBrnDatePickerParts,
} from './model/brn-date-picker-parts-model';
import {
	brnDatePickerLocked,
	brnDatePickerText,
	brnDatePickerTextRejected,
} from './model/brn-date-picker-text-derived';
import {
	BRN_DATE_PICKER_NO_REQUEST,
	BRN_DATE_PICKER_TEXT_INITIAL,
	type BrnDatePickerParsed,
	type BrnDatePickerRequest,
	type BrnDatePickerTextCommand,
	type BrnDatePickerTextContext,
	type BrnDatePickerTextEvent,
	type BrnDatePickerTextResult,
	type BrnDatePickerTextState,
} from './model/brn-date-picker-text-model';
import { nextBrnDatePickerText } from './model/brn-date-picker-text-steps';

export interface BrnDatePickerControlPart {
	readonly element: HTMLElement;
	disabled(): boolean;
}

export type BrnDatePickerTriggerRole = 'the-control' | 'beside-the-field';

function usable(parts: readonly BrnDatePickerControlPart[]): readonly BrnDatePickerControlPart[] {
	return parts.filter((part) => !part.disabled());
}

@Injectable()
export class BrnDatePickerStore<D> implements BrnFormControlGovernor<D | null>, BrnPopoverAnchorSource {
	public readonly popover = inject(BrnPopover);
	public readonly control = inject(BRN_FORM_CONTROL) as BrnFormControlRef<D | null>;
	public readonly options = inject(BRN_DATE_PICKER_OPTIONS) as BrnDatePickerOptions<D>;
	private readonly _dates = injectDateAdapter<D>();
	private readonly _injector = inject(Injector);
	private readonly _reach = computed(() => brnCalendarReachOf(this._dates, null, null));
	public readonly labelSource = inject(BrnIds).next('brn-date-picker-label-target-');
	private readonly _parts = brnProgram<
		BrnDatePickerPartsState<BrnDatePickerControlPart, HTMLElement>,
		BrnDatePickerPartsEvent<BrnDatePickerControlPart, HTMLElement>,
		never,
		null
	>({ initial: BRN_DATE_PICKER_NO_PARTS, update: nextBrnDatePickerParts, run: () => undefined });
	private readonly _program = brnProgram<
		BrnDatePickerTextState,
		BrnDatePickerTextEvent<Event>,
		BrnDatePickerTextCommand<D, Event>,
		BrnDatePickerTextResult
	>({
		initial: BRN_DATE_PICKER_TEXT_INITIAL,
		update: (state, event) => nextBrnDatePickerText(state, event, untracked(this._context)),
		run: (command) => {
			brnRunDatePickerCommand(command, {
				propose: this.control.propose,
				send: (event) => {
					this.send(event);
				},
				awaitOwner: () => {
					this._awaitOwner();
				},
				focusControl: () => {
					this.focusTarget()?.focus();
				},
			});
		},
	});
	private readonly _context = computed<BrnDatePickerTextContext<D>>(() => {
		const limits = {
			dates: this._dates,
			min: this.options.min() ?? null,
			max: this.options.max() ?? null,
			...this._reach(),
			dateDisabled: this.options.dateDisabled() ?? false,
			dateHidden: false,
		};
		return {
			value: this.control.value(),
			outOfRange: this.options.outOfRange(),
			disabled: this.control.disabled(),
			readOnly: this.control.readonly(),
			openOnClick: this.options.openOnClick(),
			closeOnSelect: this.options.closeOnSelect(),
			parse: (text) => this._parsed(text),
			inRange: (date) => !brnCalendarUnavailable(limits, date),
			displayText: this.options.displayFormat(),
			editText: this.options.editFormat(),
		};
	});

	public readonly state = this._program.state;
	public readonly text = computed(() => brnDatePickerText(this.state(), this._context()));
	public readonly displayText = computed(() => brnDatePickerText(BRN_DATE_PICKER_TEXT_INITIAL, this._context()));
	public readonly placeholder = computed(() => this.control.value() === null);
	public readonly valueIds = computed(() => brnRegistered(this._parts.state().values));
	private readonly _usableField = computed(() => usable(brnRegistered(this._parts.state().inputs)).at(-1) ?? null);
	private readonly _usable = computed(() => {
		const field = this._usableField();
		const triggers = usable(brnRegistered(this._parts.state().triggers));
		return field === null ? triggers : [field, ...triggers];
	});
	public readonly hasField = computed(() => brnRegistered(this._parts.state().inputs).length > 0);
	public readonly triggerRole = computed<BrnDatePickerTriggerRole>(() =>
		this._usableField() === null ? 'the-control' : 'beside-the-field',
	);
	public readonly locked = computed(() => brnDatePickerLocked(this._context()));
	public readonly rejected = computed(() => brnDatePickerTextRejected(this.state()));
	public readonly submission = computed(() => brnCalendarIsoDay(this._dates, this.control.value()));
	public readonly governance = computed(() => BRN_FORM_CONTROL_OWN);

	constructor() {
		this.popover.behavior.use({
			outsidePress: brnDragOutsidePress,
			announces: () => true,
			announced: (announcement) => {
				this._announced(announcement);
			},
		});
	}

	public send(event: BrnDatePickerTextEvent<Event>): BrnProgramOutcome<BrnDatePickerTextResult> {
		return this._program.send(event);
	}

	public ask(event: BrnDatePickerTextEvent<Event>): BrnDatePickerRequest {
		const outcome = this.send(event);
		return outcome.kind === 'stepped' ? outcome.result.request : BRN_DATE_PICKER_NO_REQUEST;
	}

	public attach(part: BrnDatePickerPart<BrnDatePickerControlPart, HTMLElement>): () => void {
		this._parts.send({ type: 'part-attached', part });
		return () => {
			this._parts.send({ type: 'part-detached', part });
		};
	}

	public focusTarget(): HTMLElement | null {
		return untracked(this._usable).find(({ element }) => !element.matches(':disabled'))?.element ?? null;
	}

	public takesLabel(element: HTMLElement): boolean {
		return untracked(() => {
			const { inputs, triggers } = this._parts.state();
			const taker = this._usable()[0] ?? brnRegistered(inputs).at(-1) ?? brnRegistered(triggers)[0];
			return taker?.element === element;
		});
	}

	public hasTrigger(): boolean {
		return untracked(() => brnRegistered(this._parts.state().triggers).length > 0);
	}

	public positioningAnchor(): BrnAnchor | null {
		const { inputs, triggers, anchors } = this._parts.state();
		const placed = brnRegistered(anchors).at(-1) ?? brnRegistered(inputs).at(-1)?.element;
		if (placed !== undefined) return placed;
		const popover = this.popover.api.state();
		const active = popover.kind === 'open' || popover.kind === 'closing' ? popover.owner.trigger : null;
		const opener = active === null ? null : this.popover.parts.triggerElement(active);
		const own = brnRegistered(triggers);
		return (own.find(({ element }) => element === opener) ?? own.at(-1))?.element ?? null;
	}

	public propose(
		_value: D | null,
		_reason: BrnFormControlChangeReason,
		_cause: Event,
		settle: BrnFormControlSettle,
	): void {
		settle('refused');
	}

	public valueChanged(): void {
		this.send({ type: 'value-changed' });
	}

	public formWritten(): undefined {
		return undefined;
	}

	public disabledChanged(disabled: boolean): void {
		if (disabled) this.send({ type: 'field-disabled' });
	}

	public parses(): boolean {
		return this.options.parse() !== BRN_DATE_PICKER_DEFAULTS.parse || this._dates.now() instanceof Date;
	}

	private _parsed(text: string): BrnDatePickerParsed<D> {
		if (text === '') return { kind: 'empty' };
		const value = this.options.parse()(text) ?? null;
		if (value === null || Number.isNaN(this._dates.getTime(value))) return { kind: 'invalid' };
		const { supported } = this._reach();
		return brnCalendarSupports({ dates: this._dates, supported }, value)
			? { kind: 'parsed', value }
			: { kind: 'invalid' };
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
