import { brnButtonPending } from './brn-button-context';
import type { BrnButtonContext, BrnButtonFocus, BrnButtonState } from './brn-button-model';

export type BrnButtonHost = 'button' | 'link' | 'custom-link' | 'custom';

export interface BrnButtonMarks {
	readonly role: string | null;
	readonly tabIndex: number | null;
	readonly disabled: '' | null;
	readonly ariaDisabled: 'true' | null;
	readonly dataDisabled: '' | null;
	readonly pending: '' | null;
	readonly focusVisible: '' | null;
}

export type BrnButtonOwned<T> = { readonly by: 'button' } | { readonly by: 'part'; readonly value: T };

export interface BrnButtonAttributes {
	readonly host: BrnButtonHost;
	readonly tabIndex: number | null;
	readonly role: string | null;
	readonly partRole: BrnButtonOwned<string | null>;
	readonly partTabIndex: BrnButtonOwned<number>;
}

export const BRN_BUTTON_OWNS: BrnButtonOwned<never> = { by: 'button' };

const DEFAULT_TAB_INDEX = 0;
const REMOVED_TAB_INDEX = -1;
const BUTTON_TAG = 'button';
const LINK_TAG = 'a';

export function brnButtonHost(tagName: string, nativeButton: boolean, href: boolean): BrnButtonHost {
	const tag = tagName.toLowerCase();
	if (tag === LINK_TAG && href) return nativeButton ? 'link' : 'custom-link';
	return tag === BUTTON_TAG && nativeButton ? 'button' : 'custom';
}

export function brnButtonNativeByDefault(tagName: string): boolean {
	const tag = tagName.toLowerCase();
	return tag === BUTTON_TAG || tag === LINK_TAG;
}

export function brnButtonActsAsButton(host: BrnButtonHost): boolean {
	switch (host) {
		case 'button':
		case 'link': {
			return false;
		}
		case 'custom-link':
		case 'custom': {
			return true;
		}
	}
}

function mark(on: boolean): '' | null {
	return on ? '' : null;
}

function roleOf(attributes: BrnButtonAttributes): string | null {
	switch (attributes.partRole.by) {
		case 'part': {
			return attributes.partRole.value;
		}
		case 'button': {
			return attributes.role ?? (brnButtonActsAsButton(attributes.host) ? BUTTON_TAG : null);
		}
	}
}

function tabIndexOf(attributes: BrnButtonAttributes, removed: boolean): number | null {
	switch (attributes.partTabIndex.by) {
		case 'part': {
			return attributes.partTabIndex.value;
		}
		case 'button': {
			return ownTabIndexOf(attributes, removed);
		}
	}
}

function ownTabIndexOf(attributes: BrnButtonAttributes, removed: boolean): number | null {
	switch (attributes.host) {
		case 'button': {
			return attributes.tabIndex ?? DEFAULT_TAB_INDEX;
		}
		case 'link': {
			return removed ? REMOVED_TAB_INDEX : attributes.tabIndex;
		}
		case 'custom-link':
		case 'custom': {
			return removed ? REMOVED_TAB_INDEX : (attributes.tabIndex ?? DEFAULT_TAB_INDEX);
		}
	}
}

function ariaDisabledOf(host: BrnButtonHost, context: BrnButtonContext, pending: boolean): 'true' | null {
	switch (context.availability) {
		case 'enabled': {
			return pending || context.announcedSource !== 'none' ? 'true' : null;
		}
		case 'focusable-disabled': {
			return 'true';
		}
		case 'disabled': {
			return host === 'button' ? null : 'true';
		}
	}
}

function styledOf(context: BrnButtonContext): boolean {
	switch (context.availability) {
		case 'enabled': {
			return context.announcedSource === 'announced-and-styled';
		}
		case 'focusable-disabled':
		case 'disabled': {
			return true;
		}
	}
}

function focusOf(state: BrnButtonState): BrnButtonFocus {
	switch (state.kind) {
		case 'live': {
			return state.focus;
		}
		case 'destroyed': {
			return 'blurred';
		}
	}
}

export function brnButtonMarks(
	state: BrnButtonState,
	context: BrnButtonContext,
	attributes: BrnButtonAttributes,
): BrnButtonMarks {
	const pending = brnButtonPending(state);
	const removed = context.availability === 'disabled';
	const native = attributes.host === 'button';
	return {
		role: roleOf(attributes),
		tabIndex: tabIndexOf(attributes, removed),
		disabled: mark(native && removed),
		ariaDisabled: ariaDisabledOf(attributes.host, context, pending),
		dataDisabled: mark(styledOf(context)),
		pending: mark(pending),
		focusVisible: mark(focusOf(state) === 'focus-visible' && !removed),
	};
}
