import type { BrnFormControlContext, BrnFormControlEvent, BrnFormControlSettings } from './brn-form-control-model';
import {
	brnOwnerAnswered,
	brnOwnerWithForm,
	brnOwnerWithInput,
	brnOwnerWithoutInput,
	brnOwnerWithTouch,
} from './brn-form-control-owner';

type Event<Value, Cause, Change, Touch> = BrnFormControlEvent<Value, Cause, Change, Touch>;
type Settings<Value, Change, Touch> = BrnFormControlSettings<Value, Change, Touch>;

export function brnSettingsAfter<Value, Cause, Change, Touch>(
	settings: Settings<Value, Change, Touch>,
	event: Event<Value, Cause, Change, Touch>,
	context: BrnFormControlContext<Value>,
): Partial<Settings<Value, Change, Touch>> | null {
	switch (event.type) {
		case 'value-input-changed': {
			if (event.value === undefined) {
				const owner = brnOwnerWithoutInput(settings.owner);
				return owner === settings.owner ? null : { owner };
			}
			const owner = brnOwnerWithInput(settings.owner);
			if (owner === settings.owner && context.equal(settings.value, event.value)) return null;
			return { owner, value: event.value };
		}
		case 'form-value-written':
		case 'program-value-set': {
			return { owner: brnOwnerAnswered(settings.owner), value: event.value };
		}
		case 'disabled-input-changed': {
			return settings.disabledByInput === event.disabled ? null : { disabledByInput: event.disabled };
		}
		case 'form-disabled-changed': {
			return settings.disabledByForm === event.disabled ? null : { disabledByForm: event.disabled };
		}
		case 'governor-disabled-changed': {
			return settings.disabledByGovernor === event.disabled ? null : { disabledByGovernor: event.disabled };
		}
		case 'field-disabled-changed': {
			return settings.disabledByField === event.disabled ? null : { disabledByField: event.disabled };
		}
		case 'readonly-input-changed': {
			return settings.readonly === event.readonly ? null : { readonly: event.readonly };
		}
		case 'form-change-registered': {
			return { owner: brnOwnerWithForm(settings.owner, event.listener) };
		}
		case 'form-touch-registered': {
			const owner = brnOwnerWithTouch(settings.owner, event.listener);
			return owner === settings.owner ? null : { owner };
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
		case 'focused':
		case 'blurred':
		case 'focus-lost':
		case 'popup-opened':
		case 'popup-closed':
		case 'field-render-passed':
		case 'owner-render-passed':
		case 'destroyed': {
			return null;
		}
	}
}
