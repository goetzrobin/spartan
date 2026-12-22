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
		'value-changed': 'closing "ana" value=Cherry [b] user-query in-popup close-query="an" left="an" | - | -',
		'value-changed/echo': 'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | - | -',
		'value-changed/given': 'closing "ana" value=Cherry [b] user-query in-popup close-query="an" left="an" | - | -',
		'value-changed/other-mode': 'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | - | -',
		'value-changed/answer-to-clear':
			'closing "ana" value=null [b] user-query in-popup close-query="an" left="an" | - | -',
		'value-changed/answer-to-pick':
			'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | - | -',
		'value-changed/multiple': 'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | - | -',
		'mode-changed':
			'closing "" value=[Banana] [b] hidden-in-popup in-popup close-query="an" left="an" | - | input "" none',
		'mode-changed/single': 'closing "ana" value=Cherry [b] hidden-in-popup in-popup close-query="an" left="an" | - | -',
		'value-settled': 'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | - | -',
		'value-settled/refused': 'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | - | -',
		'input-value-changed': 'closing "ch" value=Banana [b] user-query in-popup close-query="an" left="an" | - | -',
		'input-value-changed/auto': 'closing "ch" value=Banana [b] user-query in-popup close-query="an" left="an" | - | -',
		'input-value-changed/cleared':
			'closing "" value=Banana [b] hidden-in-popup in-popup close-query="an" left="an" | - | -',
		'input-value-seeded': 'closing "an" value=Banana [b] hidden-in-popup in-popup close-query="an" left="an" | - | -',
		'input-value-input-changed':
			'closing "Ch" value=Banana [b] hidden-in-popup in-popup close-query="an" left="an" asked-by-typing | - | -',
		'input-value-input-changed/same':
			'closing "Banana" value=Banana [b] hidden-in-popup in-popup close-query="an" left="an" asked-by-typing | - | -',
		'input-edited':
			'closing "ch" value=Banana [b] user-query in-popup close-query="an" left="an" asked-by-typing | - | input "ch" input-change, open input-change',
		'input-edited/autofill':
			'closing "ch" value=Banana [b] user-query in-popup close-query="an" left="an" | - | input "ch" input-change',
		'input-edited/empty':
			'closing "" value=Banana [b] user-query in-popup close-query="an" left="an" | - | input "" input-change',
		'input-edited/empty-no-click-open':
			'closing "" value=Banana [b] user-query in-popup close-query="an" left="an" | - | input "" input-change',
		'input-edited/composing':
			'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" asked-by-typing | - | open input-change',
		'input-edited/read-only': 'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | - | -',
		'composition-ended':
			'closing "ch" value=Banana [b] user-query in-popup close-query="an" left="an" asked-by-typing | - | input "ch" input-change, open input-change',
		'key-pressed':
			'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" opening=first | handled | open list-navigation',
		'key-pressed/up':
			'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" opening=last | handled | open list-navigation',
		'key-pressed/enter': 'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | - | -',
		'key-pressed/space': 'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | - | -',
		'key-pressed/escape': 'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | - | -',
		'key-pressed/backspace': 'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | - | -',
		'key-pressed/backspace-first-chip':
			'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | - | -',
		'key-pressed/backspace-stale-chips':
			'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | - | -',
		'key-pressed/home':
			'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | consumed | caret start',
		'key-pressed/end':
			'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | consumed | caret end',
		'key-pressed/character': 'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | - | -',
		'key-pressed/shift-arrow': 'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | - | -',
		'key-pressed/composing': 'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | - | -',
		'key-pressed/read-only-enter':
			'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | - | -',
		'key-pressed/read-only-arrow':
			'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" opening=first | handled | open list-navigation',
		'key-pressed/toward-chips': 'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | - | -',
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
			'closing "ana" value=Banana [b] user-query in-popup forced close-query="an" left="an" | - | keep mounted true',
		'trigger-approached/mousedown':
			'closing "ana" value=Banana [b] user-query in-popup forced close-query="an" left="an" | - | keep mounted true',
		'trigger-approached/disabled':
			'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | - | -',
		'item-hovered': 'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | - | -',
		'item-hovered/still': 'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | - | -',
		'item-hovered/off': 'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | - | -',
		'items-left': 'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | - | -',
		'items-left/touch': 'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | - | -',
		'item-pressed': 'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | - | -',
		'item-pressed/highlighted': 'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | - | -',
		'item-pressed/disabled-item':
			'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | consumed | -',
		'item-pressed/read-only': 'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | - | -',
		'item-link-pressed': 'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | - | -',
		'item-link-pressed/page': 'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | - | -',
		'item-link-pressed/skips-item-pressed':
			'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | - | -',
		'list-enter-pressed': 'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | - | -',
		'hidden-input-autofilled':
			'closing "ana" value=Banana [b] pending=none user-query in-popup forced close-query="an" left="an" | - | keep mounted true, propose Cherry none by input',
		'hidden-input-autofilled/in-collection':
			'closing "ana" value=Banana [b] pending=none user-query in-popup close-query="an" left="an" | - | propose Elderberry none by input',
		'hidden-input-focused':
			'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | - | forward focus trigger',
		'clear-pressed':
			'closing "" value=Banana [b] pending=clear-press hidden-in-popup in-popup close-query="an" left="an" | - | input "" clear-press, propose null clear-press by click, focus input',
		'clear-pressed/disabled': 'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | - | -',
		'chip-remove-pressed': 'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | - | -',
		'chip-remove-pressed/missing':
			'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | - | -',
		'chip-remove-pressed/read-only':
			'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | - | -',
		'chip-remove-pressed/disabled':
			'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | - | -',
		'chip-remove-pressed/keyboard':
			'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | - | -',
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
		'popup-closed': 'closing "ana" value=Banana [b] user-query in-popup close-query="an" left="an" | - | -',
		'popup-hidden': 'closed "" value=Banana [a b c d] hidden-in-popup in-popup | - | input "" input-clear',
		destroyed: 'destroyed | - | -',
	},
};
