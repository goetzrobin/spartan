import type { ColumnName } from './brn-combobox-table-columns.test';

export const CLOSING_IN_POPUP_TYPED_ROWS: Record<'closing/in-popup-typed', Record<ColumnName, string>> = {
	'closing/in-popup-typed': {
		'item-added':
			'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" asked-by-typing | - | -',
		'item-added/first':
			'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" asked-by-typing | - | -',
		'item-changed':
			'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" asked-by-typing | - | -',
		'item-changed/unknown': 'same | - | -',
		'item-removed':
			'closing "ana" value=Banana [] user-query in-popup close-query="an" left="an" asked-by-typing | - | -',
		'item-removed/unknown': 'same | - | -',
		'matching-changed':
			'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" asked-by-typing | - | -',
		'labels-changed':
			'closing "ana" value=Banana [] user-query in-popup close-query="an" left="an" asked-by-typing | - | -',
		'collection-changed':
			'closing "ana" value=Banana [] user-query in-popup close-query="an" left="an" asked-by-typing | - | -',
		'value-changed':
			'closing "ana" value=Cherry [b] user-query in-popup close-query="an" left="an" asked-by-typing | - | -',
		'value-changed/echo': 'same | - | -',
		'value-changed/given':
			'closing "ana" value=Cherry [b] user-query in-popup close-query="an" left="an" asked-by-typing | - | -',
		'value-changed/other-mode': 'same | - | -',
		'value-changed/answer-to-clear':
			'closing "ana" value=null [b] user-query in-popup close-query="an" left="an" asked-by-typing | - | -',
		'value-changed/answer-to-pick': 'same | - | -',
		'value-changed/multiple': 'same | - | -',
		'mode-changed':
			'closing "" value=[Banana] [b] hidden-in-popup in-popup close-query="an" left="an" asked-by-typing | - | input "" none',
		'mode-changed/single':
			'closing "ana" value=Cherry [b] hidden-in-popup in-popup close-query="an" left="an" asked-by-typing | - | -',
		'value-settled': 'same | - | -',
		'value-settled/refused': 'same | - | -',
		'input-value-changed':
			'closing "ch" value=Banana [b] user-query in-popup close-query="an" left="an" asked-by-typing | - | -',
		'input-value-changed/auto':
			'closing "ch" value=Banana [b] user-query in-popup close-query="an" left="an" asked-by-typing | - | -',
		'input-value-changed/cleared':
			'closing "" value=Banana [b] hidden-in-popup in-popup close-query="an" left="an" asked-by-typing | - | -',
		'input-value-seeded':
			'closing "an" value=Banana [b] hidden-in-popup in-popup close-query="an" left="an" asked-by-typing | - | -',
		'input-value-input-changed':
			'closing "Ch" value=Banana [b] hidden-in-popup in-popup close-query="an" left="an" asked-by-typing | - | -',
		'input-value-input-changed/same':
			'closing "Banana" value=Banana [b] hidden-in-popup in-popup close-query="an" left="an" asked-by-typing | - | -',
		'input-edited':
			'closing "ch" value=Banana [b] user-query in-popup close-query="an" left="an" asked-by-typing | - | input "ch" input-change, open input-change',
		'input-edited/autofill':
			'closing "ch" value=Banana [b] user-query in-popup close-query="an" left="an" asked-by-typing | - | input "ch" input-change',
		'input-edited/empty':
			'closing "" value=Banana [b] user-query in-popup close-query="an" left="an" asked-by-typing | - | input "" input-change',
		'input-edited/empty-no-click-open':
			'closing "" value=Banana [b] user-query in-popup close-query="an" left="an" asked-by-typing | - | input "" input-change',
		'input-edited/composing':
			'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" asked-by-typing | - | open input-change',
		'input-edited/read-only': 'same | - | -',
		'composition-ended':
			'closing "ch" value=Banana [b] user-query in-popup close-query="an" left="an" asked-by-typing | - | input "ch" input-change, open input-change',
		'key-pressed':
			'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" opening=first | handled | open list-navigation',
		'key-pressed/up':
			'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" opening=last | handled | open list-navigation',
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
			'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" opening=first | handled | open list-navigation',
		'key-pressed/toward-chips': 'same | - | -',
		'input-registered':
			'closing "" value=Banana [b] hidden-in-popup in-popup close-query="an" left="an" asked-by-typing | - | input "" none',
		'input-registered/given': 'same | - | -',
		'input-registered/seeded': 'same | - | -',
		'input-registered/beside':
			'closing "Banana" value=Banana [b] close-query="an" left="an" asked-by-typing | - | input "Banana" none, rename triggers',
		'input-pressed':
			'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | - | open input-press',
		'input-pressed/no-click-open':
			'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | - | -',
		'input-pressed/disabled': 'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | - | -',
		'trigger-pressed':
			'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | - | focus input',
		'trigger-pressed/read-only':
			'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | - | -',
		'input-area-pressed':
			'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | handled | focus input, open input-press',
		'input-area-pressed/no-click-open':
			'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | handled | focus input',
		'input-area-pressed/disabled':
			'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | handled | -',
		'trigger-key-pressed':
			'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" opening=first | consumed | focus input, open list-navigation',
		'trigger-key-pressed/other':
			'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | - | -',
		'trigger-key-pressed/disabled':
			'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | - | -',
		'trigger-key-pressed/trigger-disabled':
			'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | - | -',
		'trigger-approached':
			'closing "ana" value=Banana [b] user-query in-popup forced close-query="an" left="an" asked-by-typing | - | keep mounted true',
		'trigger-approached/mousedown':
			'closing "ana" value=Banana [b] user-query in-popup forced close-query="an" left="an" | - | keep mounted true',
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
			'closing "ana" value=Banana [b] pending=none user-query in-popup forced close-query="an" left="an" asked-by-typing | - | keep mounted true, propose Cherry none by input',
		'hidden-input-autofilled/in-collection':
			'closing "ana" value=Banana [b] pending=none user-query in-popup close-query="an" left="an" asked-by-typing | - | propose Elderberry none by input',
		'hidden-input-focused': 'same | - | forward focus trigger',
		'clear-pressed':
			'closing "" value=Banana [b] pending=clear-press hidden-in-popup in-popup close-query="an" left="an" asked-by-typing | - | input "" clear-press, propose null clear-press by click, focus input',
		'clear-pressed/disabled': 'same | - | -',
		'chip-remove-pressed': 'same | - | -',
		'chip-remove-pressed/missing': 'same | - | -',
		'chip-remove-pressed/read-only': 'same | - | -',
		'chip-remove-pressed/disabled': 'same | - | -',
		'chip-remove-pressed/keyboard': 'same | - | -',
		'chip-key-pressed':
			'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | handled | focus chip 0',
		'chip-key-pressed/past-last':
			'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | handled | focus input',
		'chip-key-pressed/remove':
			'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | consumed | focus chip 1',
		'chip-key-pressed/open':
			'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | consumed | focus input, open list-navigation',
		'chip-key-pressed/character':
			'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | - | focus input',
		'chip-key-pressed/read-only':
			'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | - | -',
		'list-rendered':
			'closing "ana" value=Banana [b] user-query in-popup list-rendered close-query="an" left="an" asked-by-typing | - | -',
		'list-removed': 'same | - | -',
		'list-changes-rendered': 'same | - | -',
		'list-changes-rendered/label-match': 'same | - | -',
		'popup-opened': 'open "ana" value=Banana [b] user-query in-popup pointer query-changed | - | -',
		'popup-opened/keyboard': 'open "ana" value=Banana [b] user-query in-popup keyboard query-changed | - | -',
		'popup-opened/given': 'open "Cherry" value=Banana [c] seeded in-popup pointer query-changed | - | -',
		'popup-opened/given-left': 'open "an" value=Banana [b] seeded in-popup pointer query-changed | - | -',
		'popup-closed': 'same | - | -',
		'popup-hidden': 'closed "" value=Banana [a b c d] hidden-in-popup in-popup | - | input "" input-clear',
		destroyed: 'destroyed | - | -',
	},
};
