import type { ColumnName } from './brn-combobox-table-columns.test';

export const CLOSING_ARROW_ROWS: Record<'closing/arrow-opening', Record<ColumnName, string>> = {
	'closing/arrow-opening': {
		'item-added': 'closing "Banana" value=Banana [a b*@1/none c d e] untouched="" opening=first | - | -',
		'item-added/first':
			'closing "Banana" value=Banana [e a b*@2/none c d] untouched="" opening=first | - | report b@2 none, scroll b',
		'item-changed': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" opening=first | - | -',
		'item-changed/unknown': 'same | - | -',
		'item-removed': 'closing "Banana" value=Banana [a c d] untouched="" opening=first | - | report none@-1 none',
		'item-removed/unknown': 'same | - | -',
		'matching-changed': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" opening=first | - | -',
		'auto-highlight-changed': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" opening=first | - | -',
		'auto-highlight-changed/when-filtered':
			'closing "Banana" value=Banana [a b*@1/none c d] untouched="" opening=first | - | -',
		'auto-highlight-changed/always':
			'closing "Banana" value=Banana [a b*@1/none c d] untouched="" opening=first | - | -',
		'labels-changed':
			'closing "Blueberry" value=Banana [a b*@1/none c d] untouched="" opening=first | - | input "Blueberry" none',
		'collection-changed': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" opening=first | - | -',
		'value-changed': 'closing "Cherry" value=Cherry [a b*@1/none c d] untouched="" | - | input "Cherry" none',
		'value-changed/echo': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'value-changed/given': 'closing "Banana" value=Cherry [a b*@1/none c d] untouched="" | - | -',
		'value-changed/other-mode': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'value-changed/answer-to-clear': 'closing "" value=null [a b*@1/none c d] untouched="" | - | input "" none',
		'value-changed/answer-to-pick': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'value-changed/multiple': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'mode-changed': 'closing "" value=[Banana] [a b*@1/none c d] user-query untouched="" | - | input "" none',
		'mode-changed/single': 'closing "Cherry" value=Cherry [a b*@1/none c d] untouched="" | - | input "Cherry" none',
		'value-settled': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'value-settled/refused': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'input-value-changed': 'closing "ch" value=Banana [a b*@1/none c d] user-query asks-highlight untouched="" | - | -',
		'input-value-changed/auto':
			'closing "ch" value=Banana [a b*@1/none c d] user-query asks-highlight untouched="" | - | -',
		'input-value-changed/cleared': 'closing "" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'input-value-seeded': 'closing "an" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'input-value-input-changed': 'closing "Ch" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'input-value-input-changed/same': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'input-edited':
			'closing "ch" value=Banana [c] user-query asks-highlight released-changed | - | input "ch" input-change, reset scroll, report none@-1 none, open input-change',
		'input-edited/autofill': 'closing "ch" value=Banana [a b*@1/none c d] untouched="" | - | input "ch" input-change',
		'input-edited/empty':
			'closing "" value=Banana [a b*@1/none c d] pending=input-clear untouched="" | - | input "" input-change, reset scroll, propose null input-clear by input',
		'input-edited/empty-no-click-open':
			'closing "" value=Banana [a b*@1/none c d] pending=input-clear untouched="" | - | input "" input-change, reset scroll, propose null input-clear by input',
		'input-edited/composing':
			'closing "Banana" value=Banana [a b*@1/none c d] asks-highlight untouched="" | - | open input-change',
		'input-edited/read-only': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'composition-ended':
			'closing "ch" value=Banana [c] user-query asks-highlight released-changed | - | input "ch" input-change, reset scroll, report none@-1 none, open input-change',
		'key-pressed':
			'closing "Banana" value=Banana [a b*@1/none c d] untouched="" opening=first | handled | open list-navigation',
		'key-pressed/up':
			'closing "Banana" value=Banana [a b*@1/none c d] untouched="" opening=last | handled | open list-navigation',
		'key-pressed/enter': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'key-pressed/space': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'key-pressed/escape': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'key-pressed/backspace': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'key-pressed/backspace-first-chip': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'key-pressed/backspace-stale-chips': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'key-pressed/home': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | consumed | caret start',
		'key-pressed/end': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | consumed | caret end',
		'key-pressed/page-down': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'key-pressed/skip-disabled':
			'closing "Banana" value=Banana [a b*@1/none c d] untouched="" opening=last | handled | open list-navigation',
		'key-pressed/jump-home': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | consumed | caret start',
		'key-pressed/jump-end': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | consumed | caret end',
		'key-pressed/jump-page-up': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'key-pressed/jump-page-down': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'key-pressed/page-up': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'key-pressed/jump-shift-end': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'key-pressed/jump-composing': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'key-pressed/jump-disabled': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'key-pressed/jump-read-only': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'key-pressed/character': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'key-pressed/shift-arrow': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'key-pressed/composing': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'key-pressed/read-only-enter': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'key-pressed/read-only-arrow':
			'closing "Banana" value=Banana [a b*@1/none c d] untouched="" opening=first | handled | open list-navigation',
		'key-pressed/toward-chips': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'input-registered':
			'closing "" value=Banana [a b*@1/none c d] hidden-in-popup in-popup untouched="" opening=first | - | input "" none, rename triggers',
		'input-registered/given':
			'closing "Banana" value=Banana [a b*@1/none c d] seeded in-popup untouched="" opening=first | - | rename triggers',
		'input-registered/seeded':
			'closing "Banana" value=Banana [a b*@1/none c d] seeded in-popup untouched="" opening=first | - | rename triggers',
		'input-registered/beside': 'same | - | -',
		'input-pressed': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | open input-press',
		'input-pressed/no-click-open': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'input-pressed/disabled': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'trigger-pressed': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | focus input',
		'trigger-pressed/read-only': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'input-area-pressed':
			'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | handled | focus input, open input-press',
		'input-area-pressed/no-click-open':
			'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | handled | focus input',
		'input-area-pressed/disabled': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | handled | -',
		'trigger-key-pressed':
			'closing "Banana" value=Banana [a b*@1/none c d] untouched="" opening=first | consumed | focus input, open list-navigation',
		'trigger-key-pressed/other': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'trigger-key-pressed/disabled': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'trigger-key-pressed/trigger-disabled': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'trigger-approached': 'closing "Banana" value=Banana [a b*@1/none c d] forced untouched="" | - | keep mounted true',
		'trigger-approached/mousedown':
			'closing "Banana" value=Banana [a b*@1/none c d] forced untouched="" | - | keep mounted true',
		'trigger-approached/disabled': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'item-hovered': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'item-hovered/still': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'item-hovered/off': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'items-left': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'items-left/touch': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'item-pressed': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'item-pressed/highlighted': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'item-pressed/disabled-item': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | consumed | -',
		'item-pressed/read-only': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'item-link-pressed': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'item-link-pressed/page': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'item-link-pressed/skips-item-pressed': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'list-enter-pressed': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'hidden-input-autofilled':
			'closing "Banana" value=Banana [a b*@1/none c d] pending=none forced untouched="" | - | keep mounted true, propose Cherry none by input',
		'hidden-input-autofilled/in-collection':
			'closing "Banana" value=Banana [a b*@1/none c d] pending=none untouched="" | - | propose Elderberry none by input',
		'hidden-input-focused':
			'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | forward focus input-or-trigger',
		'clear-pressed':
			'closing "" value=Banana [a b*@1/none c d] pending=clear-press untouched="" | - | input "" clear-press, propose null clear-press by click, focus input',
		'clear-pressed/disabled': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'chip-remove-pressed': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'chip-remove-pressed/missing': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'chip-remove-pressed/read-only': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'chip-remove-pressed/disabled': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'chip-remove-pressed/keyboard': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'chip-key-pressed': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | handled | focus chip 0',
		'chip-key-pressed/past-last':
			'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | handled | focus input',
		'chip-key-pressed/remove': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | consumed | focus chip 1',
		'chip-key-pressed/open':
			'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | consumed | focus input, open list-navigation',
		'chip-key-pressed/character': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | focus input',
		'chip-key-pressed/read-only': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'list-rendered': 'closing "Banana" value=Banana [a b*@1/none c d] list-rendered untouched="" opening=first | - | -',
		'list-removed': 'same | - | -',
		'list-changes-rendered': 'same | - | -',
		'list-changes-rendered/label-match': 'same | - | -',
		'popup-opened': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'popup-opened/keyboard': 'open "Banana" value=Banana [a b*@1/none c d] keyboard | - | -',
		'popup-opened/given':
			'open "Cherry" value=Banana [c*@0/keyboard] seeded pointer query-changed | - | report c@0 keyboard, scroll c',
		'popup-opened/given-left':
			'open "an" value=Banana [b*@0/none] seeded pointer query-changed | - | report b@0 none, scroll b',
		'popup-opened/auto': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'popup-opened/auto-pressed': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'open-granted': 'same | - | -',
		'open-refused': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'popup-closed': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'popup-hidden': 'closed "Banana" value=Banana [a b c d] | - | report none@-1 none',
		destroyed: 'destroyed | - | -',
	},
};
