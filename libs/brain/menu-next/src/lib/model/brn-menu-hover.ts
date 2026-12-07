export type BrnMenuFocusedControl =
	| { readonly kind: 'outside-menu' }
	| { readonly kind: 'textarea' }
	| { readonly kind: 'input'; readonly type: string }
	| { readonly kind: 'editable' }
	| { readonly kind: 'other' };

const NON_TEXT_INPUTS: readonly string[] = [
	'button',
	'checkbox',
	'color',
	'file',
	'hidden',
	'image',
	'radio',
	'range',
	'reset',
	'submit',
];

export function brnMenuTextEntryFocused(focused: BrnMenuFocusedControl): boolean {
	switch (focused.kind) {
		case 'textarea':
		case 'editable': {
			return true;
		}
		case 'input': {
			return !NON_TEXT_INPUTS.includes(focused.type);
		}
		case 'outside-menu':
		case 'other': {
			return false;
		}
	}
}
