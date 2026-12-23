import type { ColumnName } from './brn-combobox-table-columns.test';

export const CLOSING_IN_POPUP_TYPED_ROWS: Record<'closing/in-popup-typed', Record<ColumnName, string>> = {
	'closing/in-popup-typed': {
		'item-added': 'closing "ana" value=Banana [b] user-query in-popup asks-highlight released-changed | - | -',
		'item-added/first': 'closing "ana" value=Banana [b] user-query in-popup asks-highlight released-changed | - | -',
		'item-changed': 'closing "ana" value=Banana [b] user-query in-popup asks-highlight released-changed | - | -',
		'item-changed/unknown': 'same | - | -',
		'item-removed': 'closing "ana" value=Banana [] user-query in-popup asks-highlight released-changed | - | -',
		'item-removed/unknown': 'same | - | -',
		'matching-changed': 'closing "ana" value=Banana [b] user-query in-popup asks-highlight released-changed | - | -',
		'auto-highlight-changed': 'closing "ana" value=Banana [b] user-query in-popup released-changed | - | -',
		'auto-highlight-changed/when-filtered':
			'closing "ana" value=Banana [b] user-query in-popup asks-highlight released-changed | - | -',
		'auto-highlight-changed/always':
			'closing "ana" value=Banana [b] user-query in-popup asks-highlight released-changed | - | -',
		'labels-changed': 'closing "ana" value=Banana [] user-query in-popup asks-highlight released-changed | - | -',
		'collection-changed': 'closing "ana" value=Banana [] user-query in-popup asks-highlight released-changed | - | -',
		'value-changed': 'closing "ana" value=Cherry [b] user-query in-popup asks-highlight released-changed | - | -',
		'value-changed/echo': 'same | - | -',
		'value-changed/given': 'closing "ana" value=Cherry [b] user-query in-popup asks-highlight released-changed | - | -',
		'value-changed/other-mode': 'same | - | -',
		'value-changed/answer-to-clear':
			'closing "ana" value=null [b] user-query in-popup asks-highlight released-changed | - | -',
		'value-changed/answer-to-pick': 'same | - | -',
		'value-changed/multiple': 'same | - | -',
		'mode-changed': 'closing "" value=[Banana] [a b c d] hidden-in-popup in-popup released-changed | - | input "" none',
		'mode-changed/single':
			'closing "ana" value=Cherry [b] hidden-in-popup in-popup asks-highlight released-changed | - | -',
		'value-settled': 'same | - | -',
		'value-settled/refused': 'same | - | -',
		'input-value-changed': 'closing "ch" value=Banana [c] user-query in-popup asks-highlight released-changed | - | -',
		'input-value-changed/auto':
			'closing "ch" value=Banana [c] user-query in-popup asks-highlight released-changed | - | -',
		'input-value-changed/cleared':
			'closing "" value=Banana [a b c d] hidden-in-popup in-popup released-changed | - | -',
		'input-value-seeded':
			'closing "an" value=Banana [b] hidden-in-popup in-popup asks-highlight released-changed | - | -',
		'input-value-input-changed':
			'closing "Ch" value=Banana [c] hidden-in-popup in-popup asks-highlight released-changed | - | -',
		'input-value-input-changed/same':
			'closing "Banana" value=Banana [b] hidden-in-popup in-popup asks-highlight released-changed | - | -',
		'input-edited':
			'closing "ch" value=Banana [c] user-query in-popup asks-highlight released-changed | - | input "ch" input-change, reset scroll, open input-change',
		'input-edited/autofill':
			'closing "ch" value=Banana [c] user-query in-popup asks-highlight released-changed | - | input "ch" input-change',
		'input-edited/empty':
			'closing "" value=Banana [a b c d] user-query in-popup released-changed | - | input "" input-change, reset scroll',
		'input-edited/empty-no-click-open':
			'closing "" value=Banana [a b c d] user-query in-popup released-changed | - | input "" input-change, reset scroll',
		'input-edited/composing':
			'closing "ana" value=Banana [b] user-query in-popup asks-highlight released-changed | - | open input-change',
		'input-edited/read-only': 'same | - | -',
		'composition-ended':
			'closing "ch" value=Banana [c] user-query in-popup asks-highlight released-changed | - | input "ch" input-change, reset scroll, open input-change',
		'key-pressed':
			'closing "ana" value=Banana [b] user-query in-popup released-changed opening=first | handled | open list-navigation',
		'key-pressed/up':
			'closing "ana" value=Banana [b] user-query in-popup released-changed opening=last | handled | open list-navigation',
		'key-pressed/enter': 'same | - | -',
		'key-pressed/space': 'same | - | -',
		'key-pressed/escape': 'same | - | -',
		'key-pressed/backspace': 'same | - | -',
		'key-pressed/backspace-first-chip': 'same | - | -',
		'key-pressed/backspace-stale-chips': 'same | - | -',
		'key-pressed/home': 'same | consumed | caret start',
		'key-pressed/end': 'same | consumed | caret end',
		'key-pressed/page-down': 'same | - | -',
		'key-pressed/skip-disabled':
			'closing "ana" value=Banana [b] user-query in-popup released-changed opening=last | handled | open list-navigation',
		'key-pressed/jump-home': 'same | consumed | caret start',
		'key-pressed/jump-end': 'same | consumed | caret end',
		'key-pressed/jump-page-up': 'same | - | -',
		'key-pressed/jump-page-down': 'same | - | -',
		'key-pressed/page-up': 'same | - | -',
		'key-pressed/jump-shift-end': 'same | - | -',
		'key-pressed/jump-composing': 'same | - | -',
		'key-pressed/jump-disabled': 'same | - | -',
		'key-pressed/jump-read-only': 'same | - | -',
		'key-pressed/character': 'same | - | -',
		'key-pressed/shift-arrow': 'same | - | -',
		'key-pressed/composing': 'same | - | -',
		'key-pressed/read-only-enter': 'same | - | -',
		'key-pressed/read-only-arrow':
			'closing "ana" value=Banana [b] user-query in-popup asks-highlight released-changed opening=first | handled | open list-navigation',
		'key-pressed/toward-chips': 'same | - | -',
		'input-registered':
			'closing "" value=Banana [a b c d] hidden-in-popup in-popup released-changed | - | input "" none',
		'input-registered/given': 'same | - | -',
		'input-registered/seeded': 'same | - | -',
		'input-registered/beside':
			'closing "Banana" value=Banana [b] asks-highlight released-changed | - | input "Banana" none, rename triggers',
		'input-pressed': 'closing "ana" value=Banana [b] user-query in-popup released-changed | - | open input-press',
		'input-pressed/no-click-open': 'same | - | -',
		'input-pressed/disabled': 'same | - | -',
		'trigger-pressed': 'closing "ana" value=Banana [b] user-query in-popup released-changed | - | focus input',
		'trigger-pressed/read-only': 'same | - | -',
		'input-area-pressed':
			'closing "ana" value=Banana [b] user-query in-popup released-changed | handled | focus input, open input-press',
		'input-area-pressed/no-click-open': 'same | handled | focus input',
		'input-area-pressed/disabled': 'same | handled | -',
		'trigger-key-pressed':
			'closing "ana" value=Banana [b] user-query in-popup released-changed opening=first | consumed | focus input, open list-navigation',
		'trigger-key-pressed/other': 'same | - | -',
		'trigger-key-pressed/disabled': 'same | - | -',
		'trigger-key-pressed/trigger-disabled': 'same | - | -',
		'trigger-approached':
			'closing "ana" value=Banana [b] user-query in-popup asks-highlight forced released-changed | - | keep mounted true',
		'trigger-approached/mousedown':
			'closing "ana" value=Banana [b] user-query in-popup asks-highlight forced released-changed | - | keep mounted true',
		'trigger-approached/disabled': 'same | - | -',
		'item-hovered': 'same | - | -',
		'item-hovered/still': 'same | - | -',
		'item-hovered/off': 'same | - | -',
		'items-left': 'same | - | -',
		'items-left/touch': 'same | - | -',
		'item-pressed': 'same | - | -',
		'item-pressed/highlighted': 'same | - | -',
		'item-pressed/disabled-item': 'same | consumed | -',
		'item-pressed/read-only': 'same | - | -',
		'item-link-pressed': 'same | - | -',
		'item-link-pressed/page': 'same | - | -',
		'item-link-pressed/skips-item-pressed': 'same | - | -',
		'list-enter-pressed': 'same | - | -',
		'hidden-input-autofilled':
			'closing "ana" value=Banana [b] pending=none user-query in-popup asks-highlight forced released-changed | - | keep mounted true, propose Cherry none by input',
		'hidden-input-autofilled/in-collection':
			'closing "ana" value=Banana [b] pending=none user-query in-popup asks-highlight released-changed | - | propose Elderberry none by input',
		'hidden-input-focused': 'same | - | forward focus trigger',
		'clear-pressed':
			'closing "" value=Banana [a b c d] pending=clear-press hidden-in-popup in-popup released-changed | - | input "" clear-press, propose null clear-press by click, focus input',
		'clear-pressed/disabled': 'same | - | -',
		'chip-remove-pressed': 'same | - | -',
		'chip-remove-pressed/missing': 'same | - | -',
		'chip-remove-pressed/read-only': 'same | - | -',
		'chip-remove-pressed/disabled': 'same | - | -',
		'chip-remove-pressed/keyboard': 'same | - | -',
		'chip-key-pressed': 'same | handled | focus chip 0',
		'chip-key-pressed/past-last': 'same | handled | focus input',
		'chip-key-pressed/remove': 'same | consumed | focus chip 1',
		'chip-key-pressed/open': 'same | consumed | focus input, open list-navigation',
		'chip-key-pressed/character': 'same | - | focus input',
		'chip-key-pressed/read-only': 'same | - | -',
		'list-rendered':
			'closing "ana" value=Banana [b] user-query in-popup asks-highlight list-rendered released-changed | - | -',
		'list-removed': 'same | - | -',
		'list-changes-rendered': 'same | - | -',
		'list-changes-rendered/label-match': 'same | - | -',
		'popup-opened': 'open "ana" value=Banana [b] user-query in-popup asks-highlight pointer query-changed | - | -',
		'popup-opened/keyboard':
			'open "ana" value=Banana [b] user-query in-popup asks-highlight keyboard query-changed | - | -',
		'popup-opened/given': 'open "Cherry" value=Banana [c] seeded in-popup asks-highlight pointer query-changed | - | -',
		'popup-opened/given-left':
			'open "an" value=Banana [b] seeded in-popup asks-highlight pointer query-changed | - | -',
		'popup-opened/auto':
			'open "ana" value=Banana [b*@0/none] user-query in-popup asks-highlight pointer query-changed | - | report b@0 none, scroll b',
		'popup-opened/auto-pressed': 'open "ana" value=Banana [b] user-query in-popup pointer query-changed | - | -',
		'open-granted': 'same | - | -',
		'open-refused': 'closing "ana" value=Banana [b] user-query in-popup released-changed | - | -',
		'popup-closed': 'closing "ana" value=Banana [b] user-query in-popup released-changed | - | -',
		'popup-hidden': 'closed "" value=Banana [a b c d] hidden-in-popup in-popup | - | input "" input-clear',
		destroyed: 'destroyed | - | -',
	},
};
