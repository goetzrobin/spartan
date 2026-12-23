import { afterNextRender, computed, inject, Injectable, Injector, type Provider, untracked } from '@angular/core';
import { type BrnCalendarValue } from '@spartan-ng/brain/calendar-next';
import { BrnIds, brnProgram, type BrnProgramOutcome, brnRegistered } from '@spartan-ng/brain/core';
import { injectDateAdapter, injectDateAdapterInZone } from '@spartan-ng/brain/date-time';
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
import { BRN_DATE_PICKER_OPTIONS, type BrnDatePickerOptions } from './brn-date-picker-options';
import { brnRunDatePickerCommand } from './brn-date-picker-runner';
import { brnDatePickerEmptyValue } from './brn-date-picker-selection';
import { BrnDatePickerValues } from './brn-date-picker-values';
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
	type BrnDatePickerRequest,
	type BrnDatePickerTextCommand,
	type BrnDatePickerTextEvent,
	type BrnDatePickerTextResult,
	type BrnDatePickerTextState,
} from './model/brn-date-picker-text-model';
import { nextBrnDatePickerText } from './model/brn-date-picker-text-steps';

export interface BrnDatePickerControlPart {
	readonly element: HTMLElement;
	disabled(): boolean;
}

export interface BrnDatePickerZoned {
	zoneChanged(previous: string | undefined): void;
}

export type BrnDatePickerTriggerRole = 'the-control' | 'beside-the-field';

function usable(parts: readonly BrnDatePickerControlPart[]): readonly BrnDatePickerControlPart[] {
	return parts.filter((part) => !part.disabled());
}

@Injectable()
export class BrnDatePickerStore<D> implements BrnFormControlGovernor<BrnCalendarValue<D>>, BrnPopoverAnchorSource {
	public readonly popover = inject(BrnPopover);
	public readonly control = inject(BRN_FORM_CONTROL) as BrnFormControlRef<BrnCalendarValue<D>>;
	public readonly options = inject(BRN_DATE_PICKER_OPTIONS) as BrnDatePickerOptions<D>;
	public readonly values = new BrnDatePickerValues<D>(
		this.control,
		this.options,
		injectDateAdapter<D>(),
		injectDateAdapterInZone<D>(),
	);
	private readonly _injector = inject(Injector);
	public readonly labelSource = inject(BrnIds).next('brn-date-picker-label-target-');
	private readonly _parts = brnProgram<
		BrnDatePickerPartsState<BrnDatePickerControlPart, HTMLElement, BrnDatePickerZoned>,
		BrnDatePickerPartsEvent<BrnDatePickerControlPart, HTMLElement, BrnDatePickerZoned>,
		never,
		null
	>({ initial: BRN_DATE_PICKER_NO_PARTS, update: nextBrnDatePickerParts, run: () => undefined });
	private readonly _program = brnProgram<
		BrnDatePickerTextState,
		BrnDatePickerTextEvent<Event>,
		BrnDatePickerTextCommand<BrnCalendarValue<D>, Event>,
		BrnDatePickerTextResult
	>({
		initial: BRN_DATE_PICKER_TEXT_INITIAL,
		update: (state, event) => nextBrnDatePickerText(state, event, untracked(this.values.context)),
		run: (command) => {
			brnRunDatePickerCommand(command, {
				propose: (value, reason, cause, settle) => {
					this.control.propose(value ?? brnDatePickerEmptyValue(untracked(this.options.mode)), reason, cause, settle);
				},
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

	public readonly state = this._program.state;
	public readonly text = computed(() => brnDatePickerText(this.state(), this.values.context()));
	public readonly displayText = computed(() => brnDatePickerText(BRN_DATE_PICKER_TEXT_INITIAL, this.values.context()));
	public readonly placeholder = computed(() => this.values.context().value === null);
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
	public readonly locked = computed(() => brnDatePickerLocked(this.values.context()));
	public readonly rejected = computed(() => brnDatePickerTextRejected(this.state()));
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

	public attach(part: BrnDatePickerPart<BrnDatePickerControlPart, HTMLElement, BrnDatePickerZoned>): () => void {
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
		_value: BrnCalendarValue<D>,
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

	public zoneChanged(previous: string | undefined): void {
		for (const calendar of brnRegistered(untracked(this._parts.state).calendars)) calendar.zoneChanged(previous);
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
