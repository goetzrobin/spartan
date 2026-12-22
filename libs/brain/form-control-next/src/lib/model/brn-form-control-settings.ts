import type { BrnFormControlEquality, BrnFormControlEvent, BrnFormControlSettings } from './brn-form-control-model';
import {
	brnOwnerAnswered,
	brnOwnerWithForm,
	brnOwnerWithInput,
	brnOwnerWithoutInput,
	brnOwnerWithTouch,
} from './brn-form-control-owner';

type Event<Value, Cause, Change, Touch> = BrnFormControlEvent<Value, Cause, Change, Touch>;
type Settings<Value, Change, Touch> = BrnFormControlSettings<Value, Change, Touch>;

export type BrnFormControlValueWritten<Value, Change, Touch> = Pick<Settings<Value, Change, Touch>, 'value'> &
	Partial<Settings<Value, Change, Touch>>;

export type BrnFormControlSettingsChange<Value, Change, Touch> =
	| { readonly kind: 'unchanged' }
	| { readonly kind: 'settings'; readonly change: Partial<Omit<Settings<Value, Change, Touch>, 'value'>> }
	| {
			readonly kind: 'value-written';
			readonly change: BrnFormControlValueWritten<Value, Change, Touch>;
	  };

const UNCHANGED = { kind: 'unchanged' } as const;

export function brnSettingsAfter<Value, Cause, Change, Touch>(
	settings: Settings<Value, Change, Touch>,
	event: Event<Value, Cause, Change, Touch>,
	context: BrnFormControlEquality<Value>,
): BrnFormControlSettingsChange<Value, Change, Touch> {
	switch (event.type) {
		case 'value-input-changed': {
			if (event.value === undefined) {
				const owner = brnOwnerWithoutInput(settings.owner);
				return owner === settings.owner ? UNCHANGED : { kind: 'settings', change: { owner } };
			}
			const owner = brnOwnerWithInput(settings.owner);
			if (owner === settings.owner && context.equal(settings.value, event.value)) return UNCHANGED;
			return { kind: 'value-written', change: { owner, value: event.value } };
		}
		case 'form-value-written':
		case 'held-write-released':
		case 'program-value-set': {
			return {
				kind: 'value-written',
				change: { owner: brnOwnerAnswered(settings.owner), value: event.value },
			};
		}
		case 'disabled-input-changed': {
			return settings.disabledByInput === event.disabled
				? UNCHANGED
				: { kind: 'settings', change: { disabledByInput: event.disabled } };
		}
		case 'form-disabled-changed': {
			return settings.disabledByForm === event.disabled
				? UNCHANGED
				: { kind: 'settings', change: { disabledByForm: event.disabled } };
		}
		case 'governor-disabled-changed': {
			return settings.disabledByGovernor === event.disabled
				? UNCHANGED
				: { kind: 'settings', change: { disabledByGovernor: event.disabled } };
		}
		case 'field-disabled-changed': {
			return settings.disabledByField === event.disabled
				? UNCHANGED
				: { kind: 'settings', change: { disabledByField: event.disabled } };
		}
		case 'readonly-input-changed': {
			return settings.readonly === event.readonly
				? UNCHANGED
				: { kind: 'settings', change: { readonly: event.readonly } };
		}
		case 'form-change-registered': {
			return { kind: 'settings', change: { owner: brnOwnerWithForm(settings.owner, event.listener) } };
		}
		case 'form-touch-registered': {
			const owner = brnOwnerWithTouch(settings.owner, event.listener);
			return owner === settings.owner ? UNCHANGED : { kind: 'settings', change: { owner } };
		}
		case 'default-value-input-changed':
		case 'id-input-changed':
		case 'initialised':
		case 'rendered':
		case 'label-resolved':
		case 'change-proposed':
		case 'change-canceled':
		case 'change-announced':
		case 'change-governed':
		case 'change-reported':
		case 'told-released':
		case 'queue-resumed':
		case 'waiting-change-due':
		case 'focused':
		case 'blurred':
		case 'focus-lost':
		case 'popup-opened':
		case 'popup-closed':
		case 'field-render-passed':
		case 'owner-render-passed':
		case 'destroyed': {
			return UNCHANGED;
		}
	}
}
