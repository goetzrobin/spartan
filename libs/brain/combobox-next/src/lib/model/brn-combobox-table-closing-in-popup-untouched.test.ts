import type { ColumnName } from './brn-combobox-table-columns.test';

export const CLOSING_IN_POPUP_UNTOUCHED_ROWS: Record<'closing/in-popup-untouched', Record<ColumnName, string>> = {
	'closing/in-popup-untouched': {
		'item-added': 'closing "an" value=Banana [b*@0/none] hidden-in-popup in-popup untouched="an" | - | -',
		'item-added/first': 'closing "an" value=Banana [b*@0/none] hidden-in-popup in-popup untouched="an" | - | -',
		'item-changed': 'closing "an" value=Banana [b*@0/none] hidden-in-popup in-popup untouched="an" | - | -',
		'item-changed/unknown': 'same | - | -',
		'item-removed': 'closing "an" value=Banana [] hidden-in-popup in-popup untouched="an" | - | report none@-1 none',
		'item-removed/unknown': 'same | - | -',
		'matching-changed': 'closing "an" value=Banana [b*@0/none] hidden-in-popup in-popup untouched="an" | - | -',
		'auto-highlight-changed': 'closing "an" value=Banana [b*@0/none] hidden-in-popup in-popup untouched="an" | - | -',
		'auto-highlight-changed/when-filtered':
			'closing "an" value=Banana [b*@0/none] hidden-in-popup in-popup untouched="an" | - | -',
		'auto-highlight-changed/always':
			'closing "an" value=Banana [b*@0/none] hidden-in-popup in-popup untouched="an" | - | -',
		'labels-changed': 'closing "an" value=Banana [] hidden-in-popup in-popup untouched="an" | - | report none@-1 none',
		'collection-changed':
			'closing "an" value=Banana [] hidden-in-popup in-popup untouched="an" | - | report none@-1 none',
		'value-changed': 'closing "an" value=Cherry [b*@0/none] hidden-in-popup in-popup untouched="an" | - | -',
		'value-changed/echo': 'same | - | -',
		'value-changed/given': 'closing "an" value=Cherry [b*@0/none] hidden-in-popup in-popup untouched="an" | - | -',
		'value-changed/other-mode': 'same | - | -',
		'value-changed/answer-to-clear':
			'closing "an" value=null [b*@0/none] hidden-in-popup in-popup untouched="an" | - | -',
		'value-changed/answer-to-pick': 'same | - | -',
		'value-changed/multiple': 'same | - | -',
		'mode-changed': 'closing "" value=[Banana] [b*@0/none] hidden-in-popup in-popup untouched="an" | - | input "" none',
		'mode-changed/single': 'closing "an" value=Cherry [b*@0/none] hidden-in-popup in-popup untouched="an" | - | -',
		'value-settled': 'same | - | -',
		'value-settled/refused': 'same | - | -',
		'input-value-changed':
			'closing "ch" value=Banana [b*@0/none] user-query in-popup asks-highlight untouched="an" | - | -',
		'input-value-changed/auto':
			'closing "ch" value=Banana [b*@0/none] user-query in-popup asks-highlight untouched="an" | - | -',
		'input-value-changed/cleared':
			'closing "" value=Banana [b*@0/none] hidden-in-popup in-popup untouched="an" | - | -',
		'input-value-seeded': 'same | - | -',
		'input-value-input-changed':
			'closing "Ch" value=Banana [b*@0/none] hidden-in-popup in-popup untouched="an" | - | -',
		'input-value-input-changed/same':
			'closing "Banana" value=Banana [b*@0/none] hidden-in-popup in-popup untouched="an" | - | -',
		'input-edited':
			'closing "ch" value=Banana [c] user-query in-popup asks-highlight released-changed | - | input "ch" input-change, reset scroll, report none@-1 none, open input-change',
		'input-edited/autofill':
			'closing "ch" value=Banana [b*@0/none] hidden-in-popup in-popup untouched="an" | - | input "ch" input-change',
		'input-edited/empty':
			'closing "" value=Banana [b*@0/none] hidden-in-popup in-popup untouched="an" | - | input "" input-change, reset scroll',
		'input-edited/empty-no-click-open':
			'closing "" value=Banana [b*@0/none] hidden-in-popup in-popup untouched="an" | - | input "" input-change, reset scroll',
		'input-edited/composing':
			'closing "an" value=Banana [b*@0/none] hidden-in-popup in-popup asks-highlight untouched="an" | - | open input-change',
		'input-edited/read-only': 'same | - | -',
		'composition-ended':
			'closing "ch" value=Banana [c] user-query in-popup asks-highlight released-changed | - | input "ch" input-change, reset scroll, report none@-1 none, open input-change',
		'key-pressed':
			'closing "an" value=Banana [b*@0/none] hidden-in-popup in-popup untouched="an" opening=first | handled | open list-navigation',
		'key-pressed/up':
			'closing "an" value=Banana [b*@0/none] hidden-in-popup in-popup untouched="an" opening=last | handled | open list-navigation',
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
			'closing "an" value=Banana [b*@0/none] hidden-in-popup in-popup untouched="an" opening=last | handled | open list-navigation',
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
			'closing "an" value=Banana [b*@0/none] hidden-in-popup in-popup untouched="an" opening=first | handled | open list-navigation',
		'key-pressed/toward-chips': 'same | - | -',
		'input-registered':
			'closing "" value=Banana [b*@0/none] hidden-in-popup in-popup untouched="an" | - | input "" none',
		'input-registered/given': 'closing "an" value=Banana [b*@0/none] seeded in-popup untouched="an" | - | -',
		'input-registered/seeded': 'closing "an" value=Banana [b*@0/none] seeded in-popup untouched="an" | - | -',
		'input-registered/beside':
			'closing "Banana" value=Banana [b*@0/none] untouched="an" | - | input "Banana" none, rename triggers',
		'input-pressed': 'same | - | open input-press',
		'input-pressed/no-click-open': 'same | - | -',
		'input-pressed/disabled': 'same | - | -',
		'trigger-pressed': 'same | - | focus input',
		'trigger-pressed/read-only': 'same | - | -',
		'input-area-pressed': 'same | handled | focus input, open input-press',
		'input-area-pressed/no-click-open': 'same | handled | focus input',
		'input-area-pressed/disabled': 'same | handled | -',
		'trigger-key-pressed':
			'closing "an" value=Banana [b*@0/none] hidden-in-popup in-popup untouched="an" opening=first | consumed | focus input, open list-navigation',
		'trigger-key-pressed/other': 'same | - | -',
		'trigger-key-pressed/disabled': 'same | - | -',
		'trigger-key-pressed/trigger-disabled': 'same | - | -',
		'trigger-approached':
			'closing "an" value=Banana [b*@0/none] hidden-in-popup in-popup forced untouched="an" | - | keep mounted true',
		'trigger-approached/mousedown':
			'closing "an" value=Banana [b*@0/none] hidden-in-popup in-popup forced untouched="an" | - | keep mounted true',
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
			'closing "an" value=Banana [b*@0/none] pending=none hidden-in-popup in-popup forced untouched="an" | - | keep mounted true, propose Cherry none by input',
		'hidden-input-autofilled/in-collection':
			'closing "an" value=Banana [b*@0/none] pending=none hidden-in-popup in-popup untouched="an" | - | propose Elderberry none by input',
		'hidden-input-focused': 'same | - | forward focus trigger',
		'clear-pressed':
			'closing "" value=Banana [b*@0/none] pending=clear-press hidden-in-popup in-popup untouched="an" | - | input "" clear-press, propose null clear-press by click, focus input',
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
			'closing "an" value=Banana [b*@0/none] hidden-in-popup in-popup list-rendered untouched="an" | - | -',
		'list-removed': 'same | - | -',
		'list-changes-rendered': 'same | - | -',
		'list-changes-rendered/label-match': 'same | - | -',
		'popup-opened': 'open "an" value=Banana [b*@0/none] hidden-in-popup in-popup pointer | - | -',
		'popup-opened/keyboard': 'open "an" value=Banana [b*@0/none] hidden-in-popup in-popup keyboard | - | -',
		'popup-opened/given':
			'open "Cherry" value=Banana [c] seeded in-popup pointer query-changed | - | report none@-1 none',
		'popup-opened/given-left': 'open "an" value=Banana [b*@0/none] hidden-in-popup in-popup pointer | - | -',
		'popup-opened/auto': 'open "an" value=Banana [b*@0/none] hidden-in-popup in-popup pointer | - | -',
		'popup-opened/auto-pressed': 'open "an" value=Banana [b*@0/none] hidden-in-popup in-popup pointer | - | -',
		'open-granted': 'same | - | -',
		'open-refused': 'same | - | -',
		'popup-closed': 'same | - | -',
		'popup-hidden':
			'closed "" value=Banana [a b c d] hidden-in-popup in-popup | - | input "" input-clear, report none@-1 none',
		destroyed: 'destroyed | - | -',
	},
};
