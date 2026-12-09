import type {
	BrnButtonFocus,
	BrnButtonInputs,
	BrnButtonPointer,
	BrnButtonSourceKind,
	BrnButtonState,
} from './brn-button-model';

export type BrnButtonHost = 'button' | 'link' | 'custom';

export type BrnButtonType = 'button' | 'submit' | 'reset';

export interface BrnButtonDisabling {
	readonly hard: boolean;
	readonly soft: boolean;
	readonly announced: boolean;
	readonly styled: boolean;
	readonly blocked: boolean;
}

export interface BrnButtonMarks {
	readonly type: BrnButtonType | null;
	readonly role: 'button' | null;
	readonly tabIndex: number | null;
	readonly disabled: '' | null;
	readonly ariaDisabled: 'true' | null;
	readonly dataDisabled: '' | null;
	readonly pending: '' | null;
	readonly hover: '' | null;
	readonly press: '' | null;
	readonly focusVisible: '' | null;
}

export interface BrnButtonAttributes {
	readonly host: BrnButtonHost;
	readonly type: BrnButtonType;
	readonly tabIndex: number | null;
}

interface BrnButtonFacts {
	readonly pending: boolean;
	readonly pointer: BrnButtonPointer;
	readonly focus: BrnButtonFocus;
	readonly activeKinds: ReadonlySet<BrnButtonSourceKind>;
}

const DEFAULT_TAB_INDEX = 0;
const REMOVED_TAB_INDEX = -1;
const NATIVE_HOSTS: Readonly<Record<string, BrnButtonHost>> = { button: 'button', a: 'link' };

export function brnButtonHost(tagName: string, nativeButton: boolean): BrnButtonHost {
	return nativeButton ? (NATIVE_HOSTS[tagName.toLowerCase()] ?? 'custom') : 'custom';
}

export function brnButtonNativeByDefault(tagName: string): boolean {
	return brnButtonHost(tagName, true) !== 'custom';
}

function factsOf(state: BrnButtonState): BrnButtonFacts {
	switch (state.kind) {
		case 'live': {
			const activeKinds = new Set(state.sources.filter((source) => source.active()).map((source) => source.kind));
			return { pending: state.pending, pointer: state.pointer, focus: state.focus, activeKinds };
		}
		case 'destroyed': {
			return { pending: false, pointer: 'away', focus: 'blurred', activeKinds: new Set() };
		}
	}
}

function disablingOf(facts: BrnButtonFacts, inputs: BrnButtonInputs): BrnButtonDisabling {
	const hard = (inputs.disabled && !inputs.focusableWhenDisabled) || facts.activeKinds.has('disabled');
	const soft = inputs.disabled && inputs.focusableWhenDisabled && !hard;
	return {
		hard,
		soft,
		announced: soft || facts.pending || facts.activeKinds.size > 0,
		styled: hard || soft || facts.activeKinds.has('announced-and-styled'),
		blocked: hard || soft || facts.pending,
	};
}

export function brnButtonDisabling(state: BrnButtonState, inputs: BrnButtonInputs): BrnButtonDisabling {
	return disablingOf(factsOf(state), inputs);
}

function mark(on: boolean): '' | null {
	return on ? '' : null;
}

function tabIndexOf(attributes: BrnButtonAttributes, hard: boolean): number | null {
	switch (attributes.host) {
		case 'button': {
			return attributes.tabIndex ?? DEFAULT_TAB_INDEX;
		}
		case 'link': {
			return hard ? REMOVED_TAB_INDEX : attributes.tabIndex;
		}
		case 'custom': {
			return hard ? REMOVED_TAB_INDEX : (attributes.tabIndex ?? DEFAULT_TAB_INDEX);
		}
	}
}

function ariaDisabledOf(host: BrnButtonHost, disabling: BrnButtonDisabling): 'true' | null {
	const announced = host === 'button' ? disabling.announced && !disabling.hard : disabling.announced || disabling.hard;
	return announced ? 'true' : null;
}

export function brnButtonMarks(
	state: BrnButtonState,
	inputs: BrnButtonInputs,
	attributes: BrnButtonAttributes,
): BrnButtonMarks {
	const facts = factsOf(state);
	const disabling = disablingOf(facts, inputs);
	const native = attributes.host === 'button';
	return {
		type: native ? attributes.type : null,
		role: attributes.host === 'custom' ? 'button' : null,
		tabIndex: tabIndexOf(attributes, disabling.hard),
		disabled: mark(native && disabling.hard),
		ariaDisabled: ariaDisabledOf(attributes.host, disabling),
		dataDisabled: mark(disabling.styled),
		pending: mark(facts.pending),
		hover: mark(facts.pointer !== 'away' && !disabling.blocked),
		press: mark(facts.pointer === 'pressed' && !disabling.blocked),
		focusVisible: mark(facts.focus === 'focus-visible' && !disabling.hard),
	};
}
