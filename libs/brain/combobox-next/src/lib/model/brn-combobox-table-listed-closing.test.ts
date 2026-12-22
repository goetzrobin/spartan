import type { ColumnName } from './brn-combobox-table-columns.test';

export const LISTED_CLOSING_ROWS: Record<'closing/list-rendered', Record<ColumnName, string>> = {
	'closing/list-rendered': {
		'item-added': 'closing "Banana" value=Banana [a b*@1/none c d e] list-rendered close-query="" | - | -',
		'item-added/first':
			'closing "Banana" value=Banana [e a b*@2/none c d] list-rendered close-query="" | - | report b@2 none, scroll b',
		'item-changed': 'closing "Banana" value=Banana [a b*@1/none c d] list-rendered close-query="" | - | -',
		'item-changed/unknown': 'same | - | -',
		'item-removed': 'closing "Banana" value=Banana [a c d] list-rendered close-query="" | - | report none@-1 none',
		'item-removed/unknown': 'same | - | -',
		'matching-changed': 'closing "Banana" value=Banana [a b*@1/none c d] list-rendered close-query="" | - | -',
		'labels-changed':
			'closing "Blueberry" value=Banana [a b*@1/none c d] list-rendered close-query="" | - | input "Blueberry" none',
		'value-changed':
			'closing "Cherry" value=Cherry [a b*@1/none c d] list-rendered close-query="" | - | input "Cherry" none',
		'value-changed/echo': 'same | - | -',
		'value-changed/given': 'closing "Banana" value=Cherry [a b*@1/none c d] list-rendered close-query="" | - | -',
		'value-changed/other-mode': 'same | - | -',
		'value-changed/answer-to-clear':
			'closing "" value=null [a b*@1/none c d] list-rendered close-query="" | - | input "" none',
		'value-changed/answer-to-pick': 'same | - | -',
		'value-changed/multiple': 'same | - | -',
		'mode-changed':
			'closing "" value=[Banana] [a b*@1/none c d] user-query list-rendered close-query="" | - | input "" none',
		'mode-changed/single':
			'closing "Cherry" value=Cherry [a b*@1/none c d] list-rendered close-query="" | - | input "Cherry" none',
		'value-settled': 'same | - | -',
		'value-settled/refused': 'same | - | -',
		'input-value-changed':
			'closing "ch" value=Banana [a b*@1/none c d] user-query list-rendered close-query="" | - | -',
		'input-value-changed/auto':
			'closing "ch" value=Banana [a b*@1/none c d] user-query list-rendered close-query="" | - | -',
		'input-value-changed/cleared': 'closing "" value=Banana [a b*@1/none c d] list-rendered close-query="" | - | -',
		'input-value-input-changed': 'closing "Ch" value=Banana [a b*@1/none c d] list-rendered close-query="" | - | -',
		'input-value-input-changed/same': 'same | - | -',
		'input-edited':
			'closing "ch" value=Banana [a b*@1/none c d] user-query list-rendered close-query="" | - | input "ch" input-change, open input-change',
		'input-edited/autofill':
			'closing "ch" value=Banana [a b*@1/none c d] list-rendered close-query="" | - | input "ch" input-change',
		'input-edited/empty':
			'closing "" value=Banana [a b*@1/none c d] pending=input-clear list-rendered close-query="" | - | input "" input-change, propose null input-clear by input',
		'input-edited/empty-no-click-open':
			'closing "" value=Banana [a b*@1/none c d] pending=input-clear list-rendered close-query="" | - | input "" input-change, propose null input-clear by input',
		'input-edited/composing': 'same | - | open input-change',
		'input-edited/read-only': 'same | - | -',
		'composition-ended':
			'closing "ch" value=Banana [a b*@1/none c d] user-query list-rendered close-query="" | - | input "ch" input-change, open input-change',
		'key-pressed':
			'closing "Banana" value=Banana [a b*@1/none c d] list-rendered close-query="" opening=first | handled | open list-navigation',
		'key-pressed/up':
			'closing "Banana" value=Banana [a b*@1/none c d] list-rendered close-query="" opening=last | handled | open list-navigation',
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
			'closing "Banana" value=Banana [a b*@1/none c d] list-rendered close-query="" opening=first | handled | open list-navigation',
		'key-pressed/toward-chips': 'same | - | -',
		'input-registered':
			'closing "" value=Banana [a b*@1/none c d] hidden-in-popup in-popup list-rendered close-query="" | - | input "" none, rename triggers',
		'input-registered/given':
			'closing "Banana" value=Banana [a b*@1/none c d] seeded in-popup list-rendered close-query="" | - | rename triggers',
		'input-registered/seeded':
			'closing "Banana" value=Banana [a b*@1/none c d] seeded in-popup list-rendered close-query="" | - | rename triggers',
		'input-registered/beside': 'same | - | -',
		'input-pressed': 'same | - | open input-press',
		'input-pressed/no-click-open': 'same | - | -',
		'input-pressed/disabled': 'same | - | -',
		'trigger-pressed': 'same | - | focus input',
		'trigger-pressed/read-only': 'same | - | -',
		'input-area-pressed': 'same | handled | focus input, open input-press',
		'input-area-pressed/no-click-open': 'same | handled | focus input',
		'input-area-pressed/disabled': 'same | handled | -',
		'trigger-key-pressed':
			'closing "Banana" value=Banana [a b*@1/none c d] list-rendered close-query="" opening=first | consumed | focus input, open list-navigation',
		'trigger-key-pressed/other': 'same | - | -',
		'trigger-key-pressed/disabled': 'same | - | -',
		'trigger-key-pressed/trigger-disabled': 'same | - | -',
		'trigger-approached':
			'closing "Banana" value=Banana [a b*@1/none c d] forced list-rendered close-query="" | - | keep mounted true',
		'trigger-approached/mousedown':
			'closing "Banana" value=Banana [a b*@1/none c d] forced list-rendered close-query="" | - | keep mounted true',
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
			'closing "Banana" value=Banana [a b*@1/none c d] pending=none forced list-rendered close-query="" | - | keep mounted true, propose Cherry none by input',
		'hidden-input-autofilled/in-collection':
			'closing "Banana" value=Banana [a b*@1/none c d] pending=none list-rendered close-query="" | - | propose Elderberry none by input',
		'hidden-input-focused': 'same | - | forward focus input-or-trigger',
		'clear-pressed':
			'closing "" value=Banana [a b*@1/none c d] pending=clear-press list-rendered close-query="" | - | input "" clear-press, propose null clear-press by click, focus input',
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
		'list-rendered': 'same | - | -',
		'list-removed': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'added-items-rendered': 'same | - | -',
		'popup-opened': 'open "Banana" value=Banana [a b*@1/none c d] list-rendered pointer | - | -',
		'popup-opened/keyboard': 'open "Banana" value=Banana [a b*@1/none c d] list-rendered keyboard | - | -',
		'popup-closed': 'same | - | -',
		'popup-hidden': 'closed "Banana" value=Banana [a b c d] list-rendered | - | report none@-1 none',
		destroyed: 'destroyed | - | -',
	},
};

export const AWAITING_AUTOFILL_ROWS: Record<'closed/awaiting-autofill', Record<ColumnName, string>> = {
	'closed/awaiting-autofill': {
		'item-added':
			'closed "Banana" value=Banana [a b c d e] pending=none forced list-rendered | - | propose Elderberry none by none',
		'item-added/first':
			'closed "Banana" value=Banana [e a b c d] pending=none forced list-rendered | - | propose Elderberry none by none',
		'item-changed':
			'closed "Banana" value=Banana [a b c d] forced list-rendering autofill="elderberry" | - | await items render',
		'item-changed/unknown':
			'closed "Banana" value=Banana [a b c d] forced list-rendering autofill="elderberry" | - | await items render',
		'item-removed': 'closed "Banana" value=Banana [a c d] forced list-rendered autofill="elderberry" | - | -',
		'item-removed/unknown': 'same | - | -',
		'matching-changed': 'same | - | -',
		'labels-changed':
			'closed "Blueberry" value=Banana [b] forced list-rendered autofill="elderberry" | - | input "Blueberry" none',
		'value-changed': 'closed "Cherry" value=Cherry [a b c d] forced list-rendered | - | input "Cherry" none',
		'value-changed/echo': 'closed "Banana" value=Banana [a b c d] forced list-rendered | - | -',
		'value-changed/given': 'closed "Banana" value=Cherry [b] forced list-rendered | - | -',
		'value-changed/other-mode': 'closed "Banana" value=Banana [a b c d] forced list-rendered | - | -',
		'value-changed/answer-to-clear': 'closed "" value=null [a b c d] forced list-rendered | - | input "" none',
		'value-changed/answer-to-pick': 'closed "Banana" value=Banana [a b c d] forced list-rendered | - | -',
		'value-changed/multiple': 'closed "Banana" value=Banana [a b c d] forced list-rendered | - | -',
		'mode-changed':
			'closed "" value=[Banana] [a b c d] user-query forced list-rendered autofill="elderberry" | - | input "" none',
		'mode-changed/single':
			'closed "Cherry" value=Cherry [a b c d] forced list-rendered autofill="elderberry" | - | input "Cherry" none',
		'value-settled': 'same | - | -',
		'value-settled/refused': 'same | - | -',
		'input-value-changed': 'closed "ch" value=Banana [c] user-query forced list-rendered autofill="elderberry" | - | -',
		'input-value-changed/auto':
			'closed "ch" value=Banana [c] user-query forced list-rendered autofill="elderberry" | - | -',
		'input-value-changed/cleared':
			'closed "" value=Banana [a b c d] forced list-rendered autofill="elderberry" | - | -',
		'input-value-input-changed': 'closed "Ch" value=Banana [c] forced list-rendered autofill="elderberry" | - | -',
		'input-value-input-changed/same': 'same | - | -',
		'input-edited':
			'closed "ch" value=Banana [c] user-query forced list-rendered autofill="elderberry" | - | input "ch" input-change, open input-change',
		'input-edited/autofill':
			'closed "ch" value=Banana [c] forced list-rendered autofill="elderberry" | - | input "ch" input-change',
		'input-edited/empty':
			'closed "" value=Banana [a b c d] pending=input-clear forced list-rendered autofill="elderberry" | - | input "" input-change, propose null input-clear by input',
		'input-edited/empty-no-click-open':
			'closed "" value=Banana [a b c d] pending=input-clear forced list-rendered autofill="elderberry" | - | input "" input-change, propose null input-clear by input',
		'input-edited/composing': 'same | - | open input-change',
		'input-edited/read-only': 'same | - | -',
		'composition-ended':
			'closed "ch" value=Banana [c] user-query forced list-rendered autofill="elderberry" | - | input "ch" input-change, open input-change',
		'key-pressed':
			'closed "Banana" value=Banana [a b c d] forced list-rendered autofill="elderberry" opening=first | handled | open list-navigation',
		'key-pressed/up':
			'closed "Banana" value=Banana [a b c d] forced list-rendered autofill="elderberry" opening=last | handled | open list-navigation',
		'key-pressed/enter': 'same | - | -',
		'key-pressed/space': 'same | - | -',
		'key-pressed/escape':
			'closed "" value=Banana [a b c d] pending=escape-key forced list-rendered autofill="elderberry" | stopped | input "" escape-key, propose null escape-key by key',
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
			'closed "Banana" value=Banana [a b c d] forced list-rendered autofill="elderberry" opening=first | handled | open list-navigation',
		'key-pressed/toward-chips': 'same | - | -',
		'input-registered':
			'closed "" value=Banana [a b c d] hidden-in-popup in-popup forced list-rendered autofill="elderberry" | - | input "" none, rename triggers',
		'input-registered/given':
			'closed "Banana" value=Banana [a b c d] seeded in-popup forced list-rendered autofill="elderberry" | - | rename triggers',
		'input-registered/seeded':
			'closed "Banana" value=Banana [a b c d] seeded in-popup forced list-rendered autofill="elderberry" | - | rename triggers',
		'input-registered/beside': 'same | - | -',
		'input-pressed': 'same | - | open input-press',
		'input-pressed/no-click-open': 'same | - | -',
		'input-pressed/disabled': 'same | - | -',
		'trigger-pressed': 'same | - | focus input',
		'trigger-pressed/read-only': 'same | - | -',
		'input-area-pressed': 'same | handled | focus input, open input-press',
		'input-area-pressed/no-click-open': 'same | handled | focus input',
		'input-area-pressed/disabled': 'same | handled | -',
		'trigger-key-pressed':
			'closed "Banana" value=Banana [a b c d] forced list-rendered autofill="elderberry" opening=first | consumed | focus input, open list-navigation',
		'trigger-key-pressed/other': 'same | - | -',
		'trigger-key-pressed/disabled': 'same | - | -',
		'trigger-key-pressed/trigger-disabled': 'same | - | -',
		'trigger-approached': 'same | - | -',
		'trigger-approached/mousedown': 'same | - | -',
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
			'closed "Banana" value=Banana [a b c d] pending=none forced list-rendered | - | propose Cherry none by input',
		'hidden-input-autofilled/in-collection':
			'closed "Banana" value=Banana [a b c d] pending=none forced list-rendered | - | propose Elderberry none by input',
		'hidden-input-focused': 'same | - | forward focus input-or-trigger',
		'clear-pressed':
			'closed "" value=Banana [a b c d] pending=clear-press forced list-rendered autofill="elderberry" | - | input "" clear-press, propose null clear-press by click, focus input',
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
		'list-rendered': 'same | - | -',
		'list-removed': 'closed "Banana" value=Banana [a b c d] forced autofill="elderberry" | - | -',
		'added-items-rendered': 'same | - | -',
		'popup-opened':
			'open "Banana" value=Banana [a b*@1/none c d] forced list-rendered autofill="elderberry" pointer | - | report b@1 none, scroll b',
		'popup-opened/keyboard':
			'open "Banana" value=Banana [a b*@1/none c d] forced list-rendered autofill="elderberry" keyboard | - | report b@1 none, scroll b',
		'popup-closed': 'same | - | -',
		'popup-hidden': 'same | - | -',
		destroyed: 'destroyed | - | -',
	},
};
