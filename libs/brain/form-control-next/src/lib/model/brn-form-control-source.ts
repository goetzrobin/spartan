import type {
	BrnFormControlCommand,
	BrnFormControlConfiguring,
	BrnFormControlEvent,
	BrnFormControlReady,
	BrnFormControlValueSource,
} from './brn-form-control-model';

type Live<Value, Cause, Change, Touch> =
	BrnFormControlConfiguring<Value, Change, Touch> | BrnFormControlReady<Value, Cause, Change, Touch>;

export function brnValueSourceOf<Value, Cause, Change, Touch>(
	event: BrnFormControlEvent<Value, Cause, Change, Touch>,
): BrnFormControlValueSource {
	switch (event.type) {
		case 'change-proposed':
		case 'change-announced':
		case 'change-governed':
		case 'change-canceled': {
			return 'proposed';
		}
		case 'value-input-changed':
		case 'default-value-input-changed':
		case 'form-value-written':
		case 'program-value-set':
		case 'initialised':
		case 'disabled-input-changed':
		case 'governor-disabled-changed':
		case 'field-disabled-changed':
		case 'readonly-input-changed':
		case 'id-input-changed':
		case 'rendered':
		case 'label-resolved':
		case 'form-disabled-changed':
		case 'form-change-registered':
		case 'form-touch-registered':
		case 'focused':
		case 'blurred':
		case 'focus-lost':
		case 'popup-opened':
		case 'popup-closed':
		case 'field-render-passed':
		case 'owner-render-passed':
		case 'destroyed': {
			return 'written';
		}
	}
}

export function brnFormWriteSeen<Value, Cause, Change, Touch, State extends Live<Value, Cause, Change, Touch>>(
	before: Live<Value, Cause, Change, Touch>,
	after: State,
	event: BrnFormControlEvent<Value, Cause, Change, Touch>,
): { readonly state: State; readonly commands: readonly BrnFormControlCommand<Value, Cause, Change, Touch>[] } {
	if (event.type !== 'form-value-written' || before.formWrite.kind === 'seen') return { state: after, commands: [] };
	return {
		state: { ...after, formWrite: { kind: 'seen' } },
		commands: [{ type: 'relay-form-written', value: after.value }],
	};
}
