import type { ColumnName } from './brn-combobox-table-columns.test';

export const CLOSING_ARROW_ROWS: Record<'closing/arrow-opening', Record<ColumnName, string>> = {
	'closing/arrow-opening': {
		'item-added': 'closing "Banana" value=Banana [a b*@1/none c d e] close-query="" opening=first | - | -',
		'item-added/first':
			'closing "Banana" value=Banana [e a b*@2/none c d] close-query="" opening=first | - | report b@2 none, scroll b',
		'item-changed': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" opening=first | - | -',
		'item-changed/unknown': 'same | - | -',
		'item-removed': 'closing "Banana" value=Banana [a c d] close-query="" opening=first | - | report none@-1 none',
		'item-removed/unknown': 'same | - | -',
		'matching-changed': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" opening=first | - | -',
		'labels-changed':
			'closing "Blueberry" value=Banana [a b*@1/none c d] close-query="" opening=first | - | input "Blueberry" none',
		'collection-changed': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" opening=first | - | -',
		'value-changed': 'closing "Cherry" value=Cherry [a b*@1/none c d] close-query="" | - | input "Cherry" none',
		'value-changed/echo': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'value-changed/given': 'closing "Banana" value=Cherry [a b*@1/none c d] close-query="" | - | -',
		'value-changed/other-mode': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'value-changed/answer-to-clear': 'closing "" value=null [a b*@1/none c d] close-query="" | - | input "" none',
		'value-changed/answer-to-pick': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'value-changed/multiple': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'mode-changed': 'closing "" value=[Banana] [a b*@1/none c d] user-query close-query="" | - | input "" none',
		'mode-changed/single': 'closing "Cherry" value=Cherry [a b*@1/none c d] close-query="" | - | input "Cherry" none',
		'value-settled': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'value-settled/refused': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'input-value-changed': 'closing "ch" value=Banana [a b*@1/none c d] user-query close-query="" | - | -',
		'input-value-changed/auto': 'closing "ch" value=Banana [a b*@1/none c d] user-query close-query="" | - | -',
		'input-value-changed/cleared': 'closing "" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'input-value-seeded': 'closing "an" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'input-value-input-changed': 'closing "Ch" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'input-value-input-changed/same': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'input-edited':
			'closing "ch" value=Banana [a b*@1/none c d] user-query close-query="" typed-while-closing | - | input "ch" input-change, open input-change',
		'input-edited/autofill': 'closing "ch" value=Banana [a b*@1/none c d] close-query="" | - | input "ch" input-change',
		'input-edited/empty':
			'closing "" value=Banana [a b*@1/none c d] pending=input-clear close-query="" typed-while-closing | - | input "" input-change, propose null input-clear by input',
		'input-edited/empty-no-click-open':
			'closing "" value=Banana [a b*@1/none c d] pending=input-clear close-query="" typed-while-closing | - | input "" input-change, propose null input-clear by input',
		'input-edited/composing':
			'closing "Banana" value=Banana [a b*@1/none c d] close-query="" typed-while-closing | - | open input-change',
		'input-edited/read-only': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'composition-ended':
			'closing "ch" value=Banana [a b*@1/none c d] user-query close-query="" typed-while-closing | - | input "ch" input-change, open input-change',
		'key-pressed':
			'closing "Banana" value=Banana [a b*@1/none c d] close-query="" opening=first | handled | open list-navigation',
		'key-pressed/up':
			'closing "Banana" value=Banana [a b*@1/none c d] close-query="" opening=last | handled | open list-navigation',
		'key-pressed/enter': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'key-pressed/space': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'key-pressed/escape': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'key-pressed/backspace': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'key-pressed/backspace-first-chip': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'key-pressed/backspace-stale-chips': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'key-pressed/home': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | consumed | caret start',
		'key-pressed/end': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | consumed | caret end',
		'key-pressed/character': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'key-pressed/shift-arrow': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'key-pressed/composing': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'key-pressed/read-only-enter': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'key-pressed/read-only-arrow':
			'closing "Banana" value=Banana [a b*@1/none c d] close-query="" opening=first | handled | open list-navigation',
		'key-pressed/toward-chips': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'input-registered':
			'closing "" value=Banana [a b*@1/none c d] hidden-in-popup in-popup close-query="" opening=first | - | input "" none, rename triggers',
		'input-registered/given':
			'closing "Banana" value=Banana [a b*@1/none c d] seeded in-popup close-query="" opening=first | - | rename triggers',
		'input-registered/seeded':
			'closing "Banana" value=Banana [a b*@1/none c d] seeded in-popup close-query="" opening=first | - | rename triggers',
		'input-registered/beside': 'same | - | -',
		'input-pressed': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | open input-press',
		'input-pressed/no-click-open': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'input-pressed/disabled': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'trigger-pressed': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | focus input',
		'trigger-pressed/read-only': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'input-area-pressed':
			'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | handled | focus input, open input-press',
		'input-area-pressed/no-click-open':
			'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | handled | focus input',
		'input-area-pressed/disabled': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | handled | -',
		'trigger-key-pressed':
			'closing "Banana" value=Banana [a b*@1/none c d] close-query="" opening=first | consumed | focus input, open list-navigation',
		'trigger-key-pressed/other': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'trigger-key-pressed/disabled': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'trigger-key-pressed/trigger-disabled': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'trigger-approached':
			'closing "Banana" value=Banana [a b*@1/none c d] forced close-query="" | - | keep mounted true',
		'trigger-approached/mousedown':
			'closing "Banana" value=Banana [a b*@1/none c d] forced close-query="" | - | keep mounted true',
		'trigger-approached/disabled': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'item-hovered': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'item-hovered/still': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'item-hovered/off': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'items-left': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'items-left/touch': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'item-pressed': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'item-pressed/highlighted': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'item-pressed/disabled-item': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | consumed | -',
		'item-pressed/read-only': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'item-link-pressed': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'item-link-pressed/page': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'item-link-pressed/skips-item-pressed': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'list-enter-pressed': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'hidden-input-autofilled':
			'closing "Banana" value=Banana [a b*@1/none c d] pending=none forced close-query="" | - | keep mounted true, propose Cherry none by input',
		'hidden-input-autofilled/in-collection':
			'closing "Banana" value=Banana [a b*@1/none c d] pending=none close-query="" | - | propose Elderberry none by input',
		'hidden-input-focused':
			'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | forward focus input-or-trigger',
		'clear-pressed':
			'closing "" value=Banana [a b*@1/none c d] pending=clear-press close-query="" | - | input "" clear-press, propose null clear-press by click, focus input',
		'clear-pressed/disabled': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'chip-remove-pressed': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'chip-remove-pressed/missing': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'chip-remove-pressed/read-only': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'chip-remove-pressed/disabled': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'chip-remove-pressed/keyboard': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'chip-key-pressed': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | handled | focus chip 0',
		'chip-key-pressed/past-last':
			'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | handled | focus input',
		'chip-key-pressed/remove':
			'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | consumed | focus chip 1',
		'chip-key-pressed/open':
			'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | consumed | focus input, open list-navigation',
		'chip-key-pressed/character': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | focus input',
		'chip-key-pressed/read-only': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'list-rendered':
			'closing "Banana" value=Banana [a b*@1/none c d] list-rendered close-query="" opening=first | - | -',
		'list-removed': 'same | - | -',
		'list-changes-rendered': 'same | - | -',
		'list-changes-rendered/label-match': 'same | - | -',
		'popup-opened': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'popup-opened/keyboard': 'open "Banana" value=Banana [a b*@1/none c d] keyboard | - | -',
		'popup-opened/given':
			'open "Cherry" value=Banana [c*@0/keyboard] seeded pointer query-changed | - | report c@0 keyboard, scroll c',
		'popup-opened/given-left':
			'open "an" value=Banana [b*@0/none] seeded pointer query-changed | - | report b@0 none, scroll b',
		'popup-closed': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'popup-hidden': 'closed "Banana" value=Banana [a b c d] | - | report none@-1 none',
		destroyed: 'destroyed | - | -',
	},
};
