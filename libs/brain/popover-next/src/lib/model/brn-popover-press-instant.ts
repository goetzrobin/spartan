import type {
	BrnCloseBy,
	BrnInstantRule,
	BrnPopoverChangeReason,
	BrnPressAction,
	BrnPressInput,
} from './brn-popover-model';

export type BrnPopoverInstant = 'click' | 'dismiss' | 'focus' | 'trigger-change' | 'group';

export type BrnPressInstantRule = Extract<BrnInstantRule, 'press-popup' | 'menubar-popup'>;

export function brnKeyboardClick(input: BrnPressInput | null): BrnPopoverInstant | null {
	switch (input) {
		case 'keyboard': {
			return 'click';
		}
		case 'mouse':
		case 'touch':
		case 'pen':
		case null: {
			return null;
		}
	}
}

function menubarPressInstant(input: BrnPressInput, action: BrnPressAction): BrnPopoverInstant | null {
	switch (action) {
		case 'activate': {
			return brnKeyboardClick(input);
		}
		case 'list-navigation':
		case 'switch': {
			return 'group';
		}
	}
}

export function brnPressOpenInstant(
	input: BrnPressInput,
	action: BrnPressAction,
	rule: BrnPressInstantRule,
): BrnPopoverInstant | null {
	switch (rule) {
		case 'press-popup': {
			return brnKeyboardClick(input);
		}
		case 'menubar-popup': {
			return menubarPressInstant(input, action);
		}
	}
}

function pressPopupRequestInstant(
	reason: BrnPopoverChangeReason,
	press: BrnPressInput | null,
): BrnPopoverInstant | null {
	switch (reason) {
		case 'focus-out': {
			return 'focus';
		}
		case 'escape-key':
		case 'close-watcher':
		case 'list-navigation': {
			return 'dismiss';
		}
		case 'trigger-press': {
			return brnKeyboardClick(press);
		}
		case 'trigger-hover':
		case 'trigger-focus':
		case 'outside-press':
		case 'close-press':
		case 'swipe':
		case 'imperative-action':
		case 'disabled':
		case 'sibling-open':
		case 'none':
		case 'scroll':
		case 'window-resize':
		case 'cancel-open':
		case 'item-press':
		case 'input-change':
		case 'input-press':
		case 'input-clear': {
			return null;
		}
	}
}

function menubarRequestInstant(reason: BrnPopoverChangeReason, press: BrnPressInput | null): BrnPopoverInstant | null {
	switch (reason) {
		case 'focus-out':
		case 'trigger-focus':
		case 'trigger-hover':
		case 'sibling-open': {
			return 'group';
		}
		case 'escape-key':
		case 'close-watcher':
		case 'trigger-press':
		case 'outside-press':
		case 'close-press':
		case 'swipe':
		case 'imperative-action':
		case 'disabled':
		case 'none':
		case 'scroll':
		case 'window-resize':
		case 'cancel-open':
		case 'item-press':
		case 'input-change':
		case 'input-press':
		case 'input-clear':
		case 'list-navigation': {
			return pressPopupRequestInstant(reason, press);
		}
	}
}

function requestInstant(
	reason: BrnPopoverChangeReason,
	press: BrnPressInput | null,
	rule: BrnPressInstantRule,
): BrnPopoverInstant | null {
	switch (rule) {
		case 'press-popup': {
			return pressPopupRequestInstant(reason, press);
		}
		case 'menubar-popup': {
			return menubarRequestInstant(reason, press);
		}
	}
}

export function brnPressCloseInstant(
	reason: BrnPopoverChangeReason,
	by: BrnCloseBy,
	rule: BrnPressInstantRule,
): BrnPopoverInstant | null {
	switch (by.kind) {
		case 'request': {
			return requestInstant(reason, by.press, rule);
		}
		case 'suspension': {
			return requestInstant(reason, null, rule);
		}
		case 'prop': {
			return null;
		}
	}
}
