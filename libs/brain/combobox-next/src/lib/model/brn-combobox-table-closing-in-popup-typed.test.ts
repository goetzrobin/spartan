import type { ColumnName } from './brn-combobox-table-columns.test';

export const CLOSING_IN_POPUP_TYPED_ROWS: Record<'closing/in-popup-typed', Record<ColumnName, string>> = {
	'closing/in-popup-typed': {
		'item-added': 'closing "ana" value=Banana [b] user-query in-popup released-changed(left="an"/"an") | - | -',
		'item-added/first': 'closing "ana" value=Banana [b] user-query in-popup released-changed(left="an"/"an") | - | -',
		'item-changed': 'closing "ana" value=Banana [b] user-query in-popup released-changed(left="an"/"an") | - | -',
		'item-changed/unknown': 'same | - | -',
		'item-removed': 'closing "ana" value=Banana [] user-query in-popup released-changed(left="an"/"an") | - | -',
		'item-removed/unknown': 'same | - | -',
		'matching-changed': 'closing "ana" value=Banana [b] user-query in-popup released-changed(left="an"/"an") | - | -',
		'labels-changed': 'closing "ana" value=Banana [] user-query in-popup released-changed(left="an"/"an") | - | -',
		'collection-changed': 'closing "ana" value=Banana [] user-query in-popup released-changed(left="an"/"an") | - | -',
		'value-changed': 'closing "ana" value=Cherry [b] user-query in-popup released-changed(left="an"/"an") | - | -',
		'value-changed/echo': 'same | - | -',
		'value-changed/given':
			'closing "ana" value=Cherry [b] user-query in-popup released-changed(left="an"/"an") | - | -',
		'value-changed/other-mode': 'same | - | -',
		'value-changed/answer-to-clear':
			'closing "ana" value=null [b] user-query in-popup released-changed(left="an"/"an") | - | -',
		'value-changed/answer-to-pick': 'same | - | -',
		'value-changed/multiple': 'same | - | -',
		'mode-changed':
			'closing "" value=[Banana] [a b c d] hidden-in-popup in-popup released-changed(left="an"/"an") | - | input "" none',
		'mode-changed/single':
			'closing "ana" value=Cherry [b] hidden-in-popup in-popup released-changed(left="an"/"an") | - | -',
		'value-settled': 'same | - | -',
		'value-settled/refused': 'same | - | -',
		'input-value-changed': 'closing "ch" value=Banana [c] user-query in-popup released-changed(left="an"/"an") | - | -',
		'input-value-changed/auto':
			'closing "ch" value=Banana [c] user-query in-popup released-changed(left="an"/"an") | - | -',
		'input-value-changed/cleared':
			'closing "" value=Banana [a b c d] hidden-in-popup in-popup released-changed(left="an"/"an") | - | -',
		'input-value-seeded':
			'closing "an" value=Banana [b] hidden-in-popup in-popup released-changed(left="an"/"an") | - | -',
		'input-value-input-changed':
			'closing "Ch" value=Banana [c] hidden-in-popup in-popup released-changed(left="an"/"an") | - | -',
		'input-value-input-changed/same':
			'closing "Banana" value=Banana [b] hidden-in-popup in-popup released-changed(left="an"/"an") | - | -',
		'input-edited':
			'closing "ch" value=Banana [c] user-query in-popup released-changed(left="an"/"an") | - | input "ch" input-change, open input-change',
		'input-edited/autofill':
			'closing "ch" value=Banana [c] user-query in-popup released-changed(left="an"/"an") | - | input "ch" input-change',
		'input-edited/empty':
			'closing "" value=Banana [a b c d] user-query in-popup released-changed(left="an"/"an") | - | input "" input-change',
		'input-edited/empty-no-click-open':
			'closing "" value=Banana [a b c d] user-query in-popup released-changed(left="an"/"an") | - | input "" input-change',
		'input-edited/composing':
			'closing "ana" value=Banana [b] user-query in-popup released-changed(left="an"/"an") | - | open input-change',
		'input-edited/read-only': 'same | - | -',
		'composition-ended':
			'closing "ch" value=Banana [c] user-query in-popup released-changed(left="an"/"an") | - | input "ch" input-change, open input-change',
		'key-pressed':
			'closing "ana" value=Banana [b] user-query in-popup released-changed(left="an"/"an") opening=first | handled | open list-navigation',
		'key-pressed/up':
			'closing "ana" value=Banana [b] user-query in-popup released-changed(left="an"/"an") opening=last | handled | open list-navigation',
		'key-pressed/enter': 'same | - | -',
		'key-pressed/space': 'same | - | -',
		'key-pressed/escape': 'same | - | -',
		'key-pressed/backspace': 'same | - | -',
		'key-pressed/backspace-first-chip': 'same | - | -',
		'key-pressed/backspace-stale-chips': 'same | - | -',
		'key-pressed/home': 'same | consumed | caret start',
		'key-pressed/end': 'same | consumed | caret end',
		'key-pressed/character': 'same | - | -',
		'key-pressed/shift-arrow': 'same | - | -',
		'key-pressed/composing': 'same | - | -',
		'key-pressed/read-only-enter': 'same | - | -',
		'key-pressed/read-only-arrow':
			'closing "ana" value=Banana [b] user-query in-popup released-changed(left="an"/"an") opening=first | handled | open list-navigation',
		'key-pressed/toward-chips': 'same | - | -',
		'input-registered':
			'closing "" value=Banana [a b c d] hidden-in-popup in-popup released-changed(left="an"/"an") | - | input "" none',
		'input-registered/given': 'same | - | -',
		'input-registered/seeded': 'same | - | -',
		'input-registered/beside':
			'closing "Banana" value=Banana [b] released-changed(left="an"/"an") | - | input "Banana" none, rename triggers',
		'input-pressed': 'same | - | open input-press',
		'input-pressed/no-click-open': 'same | - | -',
		'input-pressed/disabled': 'same | - | -',
		'trigger-pressed': 'same | - | focus input',
		'trigger-pressed/read-only': 'same | - | -',
		'input-area-pressed': 'same | handled | focus input, open input-press',
		'input-area-pressed/no-click-open': 'same | handled | focus input',
		'input-area-pressed/disabled': 'same | handled | -',
		'trigger-key-pressed':
			'closing "ana" value=Banana [b] user-query in-popup released-changed(left="an"/"an") opening=first | consumed | focus input, open list-navigation',
		'trigger-key-pressed/other': 'same | - | -',
		'trigger-key-pressed/disabled': 'same | - | -',
		'trigger-key-pressed/trigger-disabled': 'same | - | -',
		'trigger-approached':
			'closing "ana" value=Banana [b] user-query in-popup forced released-changed(left="an"/"an") | - | keep mounted true',
		'trigger-approached/mousedown':
			'closing "ana" value=Banana [b] user-query in-popup forced released-changed(left="an"/"an") | - | keep mounted true',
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
			'closing "ana" value=Banana [b] pending=none user-query in-popup forced released-changed(left="an"/"an") | - | keep mounted true, propose Cherry none by input',
		'hidden-input-autofilled/in-collection':
			'closing "ana" value=Banana [b] pending=none user-query in-popup released-changed(left="an"/"an") | - | propose Elderberry none by input',
		'hidden-input-focused': 'same | - | forward focus trigger',
		'clear-pressed':
			'closing "" value=Banana [a b c d] pending=clear-press hidden-in-popup in-popup released-changed(left="an"/"an") | - | input "" clear-press, propose null clear-press by click, focus input',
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
			'closing "ana" value=Banana [b] user-query in-popup list-rendered released-changed(left="an"/"an") | - | -',
		'list-removed': 'same | - | -',
		'list-changes-rendered': 'same | - | -',
		'list-changes-rendered/label-match': 'same | - | -',
		'popup-opened': 'open "ana" value=Banana [b] user-query in-popup pointer query-changed | - | -',
		'popup-opened/keyboard': 'open "ana" value=Banana [b] user-query in-popup keyboard query-changed | - | -',
		'popup-opened/given': 'open "Cherry" value=Banana [c] seeded in-popup pointer query-changed | - | -',
		'popup-opened/given-left': 'open "an" value=Banana [b] seeded in-popup pointer query-changed | - | -',
		'open-refused': 'closing "ana" value=Banana [b] user-query in-popup left="an"/"an" | - | -',
		'popup-closed': 'same | - | -',
		'popup-hidden': 'closed "" value=Banana [a b c d] hidden-in-popup in-popup | - | input "" input-clear',
		destroyed: 'destroyed | - | -',
	},
};
