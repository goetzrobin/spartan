import type { ColumnName } from './brn-combobox-table-columns.test';

export const CLOSING_ROWS: Record<'closing' | 'closing/proposing', Record<ColumnName, string>> = {
	closing: {
		'item-added': 'closing "Banana" value=Banana [a b*@1/none c d e] close-query="" | - | -',
		'item-added/first':
			'closing "Banana" value=Banana [e a b*@2/none c d] close-query="" | - | report b@2 none, scroll b',
		'item-changed': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'item-changed/unknown': 'same | - | -',
		'item-removed': 'closing "Banana" value=Banana [a c d] close-query="" | - | report none@-1 none',
		'item-removed/unknown': 'same | - | -',
		'matching-changed': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'labels-changed': 'closing "Blueberry" value=Banana [a b*@1/none c d] close-query="" | - | input "Blueberry" none',
		'collection-changed': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'value-changed': 'closing "Cherry" value=Cherry [a b*@1/none c d] close-query="" | - | input "Cherry" none',
		'value-changed/echo': 'same | - | -',
		'value-changed/given': 'closing "Banana" value=Cherry [a b*@1/none c d] close-query="" | - | -',
		'value-changed/other-mode': 'same | - | -',
		'value-changed/answer-to-clear': 'closing "" value=null [a b*@1/none c d] close-query="" | - | input "" none',
		'value-changed/answer-to-pick': 'same | - | -',
		'value-changed/multiple': 'same | - | -',
		'mode-changed': 'closing "" value=[Banana] [a b*@1/none c d] user-query close-query="" | - | input "" none',
		'mode-changed/single': 'closing "Cherry" value=Cherry [a b*@1/none c d] close-query="" | - | input "Cherry" none',
		'value-settled': 'same | - | -',
		'value-settled/refused': 'same | - | -',
		'input-value-changed': 'closing "ch" value=Banana [a b*@1/none c d] user-query close-query="" | - | -',
		'input-value-changed/auto': 'closing "ch" value=Banana [a b*@1/none c d] user-query close-query="" | - | -',
		'input-value-changed/cleared': 'closing "" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'input-value-seeded': 'closing "an" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'input-value-input-changed': 'closing "Ch" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'input-value-input-changed/same': 'same | - | -',
		'input-edited':
			'closing "ch" value=Banana [a b*@1/none c d] user-query close-query="" typed-while-closing | - | input "ch" input-change, open input-change',
		'input-edited/autofill': 'closing "ch" value=Banana [a b*@1/none c d] close-query="" | - | input "ch" input-change',
		'input-edited/empty':
			'closing "" value=Banana [a b*@1/none c d] pending=input-clear close-query="" typed-while-closing | - | input "" input-change, propose null input-clear by input',
		'input-edited/empty-no-click-open':
			'closing "" value=Banana [a b*@1/none c d] pending=input-clear close-query="" typed-while-closing | - | input "" input-change, propose null input-clear by input',
		'input-edited/composing':
			'closing "Banana" value=Banana [a b*@1/none c d] close-query="" typed-while-closing | - | open input-change',
		'input-edited/read-only': 'same | - | -',
		'composition-ended':
			'closing "ch" value=Banana [a b*@1/none c d] user-query close-query="" typed-while-closing | - | input "ch" input-change, open input-change',
		'key-pressed':
			'closing "Banana" value=Banana [a b*@1/none c d] close-query="" opening=first | handled | open list-navigation',
		'key-pressed/up':
			'closing "Banana" value=Banana [a b*@1/none c d] close-query="" opening=last | handled | open list-navigation',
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
			'closing "Banana" value=Banana [a b*@1/none c d] close-query="" opening=first | handled | open list-navigation',
		'key-pressed/toward-chips': 'same | - | -',
		'input-registered':
			'closing "" value=Banana [a b*@1/none c d] hidden-in-popup in-popup close-query="" | - | input "" none, rename triggers',
		'input-registered/given':
			'closing "Banana" value=Banana [a b*@1/none c d] seeded in-popup close-query="" | - | rename triggers',
		'input-registered/seeded':
			'closing "Banana" value=Banana [a b*@1/none c d] seeded in-popup close-query="" | - | rename triggers',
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
			'closing "Banana" value=Banana [a b*@1/none c d] close-query="" opening=first | consumed | focus input, open list-navigation',
		'trigger-key-pressed/other': 'same | - | -',
		'trigger-key-pressed/disabled': 'same | - | -',
		'trigger-key-pressed/trigger-disabled': 'same | - | -',
		'trigger-approached':
			'closing "Banana" value=Banana [a b*@1/none c d] forced close-query="" | - | keep mounted true',
		'trigger-approached/mousedown':
			'closing "Banana" value=Banana [a b*@1/none c d] forced close-query="" | - | keep mounted true',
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
			'closing "Banana" value=Banana [a b*@1/none c d] pending=none forced close-query="" | - | keep mounted true, propose Cherry none by input',
		'hidden-input-autofilled/in-collection':
			'closing "Banana" value=Banana [a b*@1/none c d] pending=none close-query="" | - | propose Elderberry none by input',
		'hidden-input-focused': 'same | - | forward focus input-or-trigger',
		'clear-pressed':
			'closing "" value=Banana [a b*@1/none c d] pending=clear-press close-query="" | - | input "" clear-press, propose null clear-press by click, focus input',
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
		'list-rendered': 'closing "Banana" value=Banana [a b*@1/none c d] list-rendered close-query="" | - | -',
		'list-removed': 'same | - | -',
		'list-changes-rendered': 'same | - | -',
		'list-changes-rendered/label-match': 'same | - | -',
		'popup-opened': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'popup-opened/keyboard': 'open "Banana" value=Banana [a b*@1/none c d] keyboard | - | -',
		'popup-opened/given': 'open "Cherry" value=Banana [c] seeded pointer query-changed | - | report none@-1 none',
		'popup-opened/given-left':
			'open "an" value=Banana [b*@0/none] seeded pointer query-changed | - | report b@0 none, scroll b',
		'popup-closed': 'same | - | -',
		'popup-hidden': 'closed "Banana" value=Banana [a b c d] | - | report none@-1 none',
		destroyed: 'destroyed | - | -',
	},
	'closing/proposing': {
		'item-added': 'closing "Banana" value=Banana [a b*@1/none c d e] pending=item-press(close) close-query="" | - | -',
		'item-added/first':
			'closing "Banana" value=Banana [e a b*@2/none c d] pending=item-press(close) close-query="" | - | report b@2 none, scroll b',
		'item-changed': 'closing "Banana" value=Banana [a b*@1/none c d] pending=item-press(close) close-query="" | - | -',
		'item-changed/unknown': 'same | - | -',
		'item-removed':
			'closing "Banana" value=Banana [a c d] pending=item-press(close) close-query="" | - | report none@-1 none',
		'item-removed/unknown': 'same | - | -',
		'matching-changed':
			'closing "Banana" value=Banana [a b*@1/none c d] pending=item-press(close) close-query="" | - | -',
		'labels-changed':
			'closing "Blueberry" value=Banana [a b*@1/none c d] pending=item-press(close) close-query="" | - | input "Blueberry" none',
		'collection-changed':
			'closing "Banana" value=Banana [a b*@1/none c d] pending=item-press(close) close-query="" | - | -',
		'value-changed': 'closing "Cherry" value=Cherry [a b*@1/none c d] close-query="" | - | input "Cherry" item-press',
		'value-changed/echo':
			'closing "Banana" value=Banana [a b*@1/none c d] pending=item-press(close)/answered close-query="" | - | -',
		'value-changed/given':
			'closing "Banana" value=Cherry [a b*@1/none c d] close-query="" | - | input "Cherry" item-press',
		'value-changed/other-mode': 'same | - | -',
		'value-changed/answer-to-clear':
			'closing "Banana" value=null [a b*@1/none c d] pending=item-press(close)/answered close-query="" | - | -',
		'value-changed/answer-to-pick': 'same | - | -',
		'value-changed/multiple': 'same | - | -',
		'mode-changed': 'closing "" value=[Banana] [a b*@1/none c d] user-query close-query="" | - | input "" none',
		'mode-changed/single': 'closing "Cherry" value=Cherry [a b*@1/none c d] close-query="" | - | input "Cherry" none',
		'value-settled': 'closing "Cherry" value=Cherry [a b*@1/none c d] close-query="" | - | input "Cherry" item-press',
		'value-settled/refused': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'input-value-changed':
			'closing "ch" value=Banana [a b*@1/none c d] pending=item-press(close) user-query close-query="" | - | -',
		'input-value-changed/auto':
			'closing "ch" value=Banana [a b*@1/none c d] pending=item-press(close) user-query close-query="" | - | -',
		'input-value-changed/cleared':
			'closing "" value=Banana [a b*@1/none c d] pending=item-press(close) close-query="" | - | -',
		'input-value-seeded':
			'closing "an" value=Banana [a b*@1/none c d] pending=item-press(close) close-query="" | - | -',
		'input-value-input-changed':
			'closing "Ch" value=Banana [a b*@1/none c d] pending=item-press(close) close-query="" | - | -',
		'input-value-input-changed/same': 'same | - | -',
		'input-edited':
			'closing "ch" value=Banana [a b*@1/none c d] pending=item-press(close) user-query close-query="" typed-while-closing | - | input "ch" input-change, open input-change',
		'input-edited/autofill':
			'closing "ch" value=Banana [a b*@1/none c d] pending=item-press(close) close-query="" | - | input "ch" input-change',
		'input-edited/empty':
			'closing "" value=Banana [a b*@1/none c d] pending=input-clear close-query="" typed-while-closing | - | input "" input-change, propose null input-clear by input',
		'input-edited/empty-no-click-open':
			'closing "" value=Banana [a b*@1/none c d] pending=input-clear close-query="" typed-while-closing | - | input "" input-change, propose null input-clear by input',
		'input-edited/composing':
			'closing "Banana" value=Banana [a b*@1/none c d] pending=item-press(close) close-query="" typed-while-closing | - | open input-change',
		'input-edited/read-only': 'same | - | -',
		'composition-ended':
			'closing "ch" value=Banana [a b*@1/none c d] pending=item-press(close) user-query close-query="" typed-while-closing | - | input "ch" input-change, open input-change',
		'key-pressed':
			'closing "Banana" value=Banana [a b*@1/none c d] pending=item-press(close) close-query="" opening=first | handled | open list-navigation',
		'key-pressed/up':
			'closing "Banana" value=Banana [a b*@1/none c d] pending=item-press(close) close-query="" opening=last | handled | open list-navigation',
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
			'closing "Banana" value=Banana [a b*@1/none c d] pending=item-press(close) close-query="" opening=first | handled | open list-navigation',
		'key-pressed/toward-chips': 'same | - | -',
		'input-registered':
			'closing "" value=Banana [a b*@1/none c d] pending=item-press(close) hidden-in-popup in-popup close-query="" | - | input "" none, rename triggers',
		'input-registered/given':
			'closing "Banana" value=Banana [a b*@1/none c d] pending=item-press(close) seeded in-popup close-query="" | - | rename triggers',
		'input-registered/seeded':
			'closing "Banana" value=Banana [a b*@1/none c d] pending=item-press(close) seeded in-popup close-query="" | - | rename triggers',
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
			'closing "Banana" value=Banana [a b*@1/none c d] pending=item-press(close) close-query="" opening=first | consumed | focus input, open list-navigation',
		'trigger-key-pressed/other': 'same | - | -',
		'trigger-key-pressed/disabled': 'same | - | -',
		'trigger-key-pressed/trigger-disabled': 'same | - | -',
		'trigger-approached':
			'closing "Banana" value=Banana [a b*@1/none c d] pending=item-press(close) forced close-query="" | - | keep mounted true',
		'trigger-approached/mousedown':
			'closing "Banana" value=Banana [a b*@1/none c d] pending=item-press(close) forced close-query="" | - | keep mounted true',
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
			'closing "Banana" value=Banana [a b*@1/none c d] pending=none forced close-query="" | - | keep mounted true, propose Cherry none by input',
		'hidden-input-autofilled/in-collection':
			'closing "Banana" value=Banana [a b*@1/none c d] pending=none close-query="" | - | propose Elderberry none by input',
		'hidden-input-focused': 'same | - | forward focus input-or-trigger',
		'clear-pressed':
			'closing "" value=Banana [a b*@1/none c d] pending=clear-press close-query="" | - | input "" clear-press, propose null clear-press by click, focus input',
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
			'closing "Banana" value=Banana [a b*@1/none c d] pending=item-press(close) list-rendered close-query="" | - | -',
		'list-removed': 'same | - | -',
		'list-changes-rendered': 'same | - | -',
		'list-changes-rendered/label-match': 'same | - | -',
		'popup-opened': 'open "Banana" value=Banana [a b*@1/none c d] pending=item-press(close) pointer | - | -',
		'popup-opened/keyboard': 'open "Banana" value=Banana [a b*@1/none c d] pending=item-press(close) keyboard | - | -',
		'popup-opened/given':
			'open "Cherry" value=Banana [c] pending=item-press(close) seeded pointer query-changed | - | report none@-1 none',
		'popup-opened/given-left':
			'open "an" value=Banana [b*@0/none] pending=item-press(close) seeded pointer query-changed | - | report b@0 none, scroll b',
		'popup-closed': 'same | - | -',
		'popup-hidden': 'closed "Banana" value=Banana [a b c d] pending=item-press(close) | - | report none@-1 none',
		destroyed: 'destroyed | - | -',
	},
};
