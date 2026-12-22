import type {
	BrnDatePickerParsed,
	BrnDatePickerTextContext,
	BrnDatePickerTextState,
} from './brn-date-picker-text-model';

export function brnDatePickerText<Value>(
	state: BrnDatePickerTextState,
	context: Pick<BrnDatePickerTextContext<Value>, 'value' | 'displayText' | 'editText'>,
): string {
	switch (state.kind) {
		case 'showing': {
			return context.value === null ? '' : context.displayText(context.value);
		}
		case 'focused': {
			return context.value === null ? '' : context.editText(context.value);
		}
		case 'editing':
		case 'proposing':
		case 'awaiting-owner':
		case 'rejected': {
			return state.text;
		}
	}
}

export function brnDatePickerTyped<Value>(
	text: string,
	context: Pick<BrnDatePickerTextContext<Value>, 'parse' | 'inRange' | 'outOfRange'>,
): BrnDatePickerParsed<Value> {
	const parsed = context.parse(text);
	switch (parsed.kind) {
		case 'empty':
		case 'invalid': {
			return parsed;
		}
		case 'parsed': {
			switch (context.outOfRange) {
				case 'accept': {
					return parsed;
				}
				case 'refuse': {
					return context.inRange(parsed.value) ? parsed : { kind: 'invalid' };
				}
			}
		}
	}
}

export function brnDatePickerLocked(
	context: Pick<BrnDatePickerTextContext<unknown>, 'disabled' | 'readOnly'>,
): boolean {
	return context.disabled || context.readOnly;
}

export function brnDatePickerTextRejected(state: BrnDatePickerTextState): boolean {
	switch (state.kind) {
		case 'showing':
		case 'focused':
		case 'editing':
		case 'proposing':
		case 'awaiting-owner': {
			return false;
		}
		case 'rejected': {
			return true;
		}
	}
}
