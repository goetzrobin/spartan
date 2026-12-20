import type { ColumnName } from './brn-combobox-table-columns.test';

export const OPEN_MULTIPLE_ROWS: Record<'open/multiple' | 'open/multiple-picking', Record<ColumnName, string>> = {
	'open/multiple': {
		'item-added': 'open "" value=[Banana Cherry] [a b*@1/none c d e] pointer | - | -',
		'item-added/first': 'open "" value=[Banana Cherry] [e a b*@2/none c d] pointer | - | report b@2 none, scroll b',
		'item-changed': 'open "" value=[Banana Cherry] [a b*@1/none c d] pointer | - | -',
		'item-changed/unknown': 'same | - | -',
		'item-removed': 'open "" value=[Banana Cherry] [a c d] pointer | - | report none@-1 none',
		'item-removed/unknown': 'same | - | -',
		'matching-changed': 'open "" value=[Banana Cherry] [a b*@1/none c d] pointer | - | -',
		'labels-changed': 'open "" value=[Banana Cherry] [a b*@1/none c d] pointer | - | -',
		'value-changed': 'same | - | -',
		'value-changed/given': 'same | - | -',
		'value-changed/other-mode': 'open "" value=[Cherry] [a b c d] pointer | - | report none@-1 none',
		'value-changed/answer-to-clear': 'same | - | -',
		'value-changed/answer-to-pick': 'open "" value=[Banana Cherry Apple] [a b c d] pointer | - | report none@-1 none',
		'value-changed/multiple': 'open "" value=[Apple Banana Cherry] [a b c d] pointer | - | report none@-1 none',
		'mode-changed': 'open "" value=[Banana] [a b*@1/none c d] pointer | - | -',
		'mode-changed/single': 'open "Cherry" value=Cherry [a b*@1/none c d] pointer | - | input "Cherry" none',
		'value-settled': 'same | - | -',
		'value-settled/refused': 'same | - | -',
		'input-value-changed': 'open "ch" value=[Banana Cherry] [c] query-changed pointer | - | report none@-1 none',
		'input-value-changed/auto':
			'open "ch" value=[Banana Cherry] [c*@0/none] query-changed pointer | - | report c@0 none, scroll c',
		'input-value-changed/cleared': 'open "" value=[Banana Cherry] [a b*@1/none c d] pointer | - | -',
		'input-value-input-changed': 'open "Ch" value=[Banana Cherry] [c] pointer | - | report none@-1 none',
		'input-value-input-changed/same':
			'open "Banana" value=[Banana Cherry] [b*@0/none] pointer | - | report b@0 none, scroll b',
		'input-edited':
			'open "ch" value=[Banana Cherry] [c] query-changed pointer | - | input "ch" input-change, report none@-1 none',
		'input-edited/autofill':
			'open "ch" value=[Banana Cherry] [c] pointer | - | input "ch" input-change, report none@-1 none',
		'input-edited/empty':
			'open "" value=[Banana Cherry] [a b c d] pointer | - | input "" input-change, report none@-1 none',
		'input-edited/empty-no-click-open':
			'open "" value=[Banana Cherry] [a b c d] pointer | - | input "" input-change, report none@-1 none, close input-clear',
		'input-edited/composing': 'open "" value=[Banana Cherry] [a b c d] pointer | - | report none@-1 none',
		'input-edited/read-only': 'same | - | -',
		'composition-ended':
			'open "ch" value=[Banana Cherry] [c] query-changed pointer | - | input "ch" input-change, report none@-1 none',
		'key-pressed':
			'open "" value=[Banana Cherry] [a b c*@2/keyboard d] keyboard | handled | report c@2 keyboard, scroll c',
		'key-pressed/up':
			'open "" value=[Banana Cherry] [a*@0/keyboard b c d] keyboard | handled | report a@0 keyboard, scroll a',
		'key-pressed/enter': 'same | consumed | click b',
		'key-pressed/space': 'same | consumed | click b',
		'key-pressed/escape': 'same | - | -',
		'key-pressed/backspace':
			'open "" value=[Banana Cherry] [a b c d] pending=none pointer | - | report none@-1 keyboard, propose [Banana] none',
		'key-pressed/home': 'same | consumed | caret start',
		'key-pressed/end': 'same | consumed | caret end',
		'key-pressed/character': 'same | - | -',
		'key-pressed/shift-arrow': 'same | - | -',
		'key-pressed/composing': 'same | - | -',
		'key-pressed/read-only-enter': 'same | consumed | -',
		'input-registered': 'open "" value=[Banana Cherry] [a b*@1/none c d] in-popup pointer | - | -',
		'input-registered/given': 'open "" value=[Banana Cherry] [a b*@1/none c d] in-popup pointer | - | -',
		'input-registered/seeded': 'open "" value=[Banana Cherry] [a b*@1/none c d] in-popup pointer | - | -',
		'input-registered/beside': 'same | - | -',
		'input-pressed': 'open "" value=[Banana Cherry] [a b*@1/none c d] pointer | - | -',
		'input-pressed/no-click-open': 'open "" value=[Banana Cherry] [a b*@1/none c d] pointer | - | -',
		'input-pressed/disabled': 'same | - | -',
		'trigger-pressed': 'same | - | focus input',
		'trigger-pressed/read-only': 'same | - | -',
		'item-hovered': 'open "" value=[Banana Cherry] [a b c*@2/pointer d] pointer | - | report c@2 pointer',
		'item-hovered/still': 'same | - | -',
		'item-hovered/off': 'open "" value=[Banana Cherry] [a b*@1/none c d] pointer | - | -',
		'items-left': 'open "" value=[Banana Cherry] [a b c d] pointer | - | report none@-1 pointer',
		'items-left/touch': 'same | - | -',
		'item-pressed':
			'open "" value=[Banana Cherry] [a b*@1/none c d] pending=item-press(keep) pointer | - | propose [Banana] item-press',
		'item-pressed/disabled-item': 'same | consumed | -',
		'item-pressed/read-only': 'same | - | -',
		'list-enter-pressed': 'same | consumed | click b',
		'hidden-input-autofilled': 'same | - | -',
		'hidden-input-focused': 'same | - | forward focus input-or-trigger',
		'clear-pressed':
			'open "" value=[Banana Cherry] [a b*@1/none c d] pending=clear-press pointer | - | report none@-1 pointer, input "" clear-press, propose [] clear-press, focus input, report b@1 none, scroll b',
		'clear-pressed/disabled': 'same | - | -',
		'chip-remove-pressed':
			'open "" value=[Banana Cherry] [a b c d] pending=chip-remove-press pointer | stopped | report none@-1 pointer, propose [Cherry] chip-remove-press, focus input',
		'chip-remove-pressed/missing': 'same | - | -',
		'chip-remove-pressed/read-only': 'same | - | -',
		'chip-remove-pressed/disabled': 'same | - | -',
		'chip-remove-pressed/keyboard':
			'open "" value=[Banana Cherry] [a b c d] pending=chip-remove-press pointer | consumed | report none@-1 keyboard, propose [Cherry] chip-remove-press, focus input',
		'popup-opened': 'same | - | -',
		'popup-opened/keyboard': 'same | - | -',
		'popup-closed': 'closing "" value=[Banana Cherry] [a b*@1/none c d] close-query="" | - | -',
		'popup-hidden': 'same | - | -',
		destroyed: 'destroyed | - | -',
	},
	'open/multiple-picking': {
		'item-added': 'open "a" value=[Banana Cherry] [a b d] pending=item-press(close) query-changed pointer | - | -',
		'item-added/first':
			'open "a" value=[Banana Cherry] [a b d] pending=item-press(close) query-changed pointer | - | -',
		'item-changed': 'open "a" value=[Banana Cherry] [a b d] pending=item-press(close) query-changed pointer | - | -',
		'item-changed/unknown': 'same | - | -',
		'item-removed': 'open "a" value=[Banana Cherry] [a d] pending=item-press(close) query-changed pointer | - | -',
		'item-removed/unknown': 'same | - | -',
		'matching-changed':
			'open "a" value=[Banana Cherry] [a b d] pending=item-press(close) query-changed pointer | - | -',
		'labels-changed': 'open "a" value=[Banana Cherry] [a d] pending=item-press(close) query-changed pointer | - | -',
		'value-changed': 'same | - | -',
		'value-changed/given': 'same | - | -',
		'value-changed/other-mode':
			'open "a" value=[Cherry] [a b d] pending=item-press(close)/answered query-changed pointer | - | -',
		'value-changed/answer-to-clear': 'same | - | -',
		'value-changed/answer-to-pick': 'open "a" value=[Banana Cherry Apple] [a b d] query-changed pointer | - | -',
		'value-changed/multiple':
			'open "a" value=[Apple Banana Cherry] [a b d] pending=item-press(close)/answered query-changed pointer | - | -',
		'mode-changed': 'open "" value=[Banana] [a b*@1/none c d] pointer | - | input "" none, report b@1 none, scroll b',
		'mode-changed/single': 'open "Cherry" value=Cherry [a b c d] pointer | - | input "Cherry" none',
		'value-settled': 'open "a" value=[Banana Cherry Apple] [a b d] query-changed pointer | - | -',
		'value-settled/refused': 'open "a" value=[Banana Cherry] [a b d] query-changed pointer | - | -',
		'input-value-changed':
			'open "ch" value=[Banana Cherry] [c] pending=item-press(close) query-changed pointer | - | -',
		'input-value-changed/auto':
			'open "ch" value=[Banana Cherry] [c*@0/none] pending=item-press(close) query-changed pointer | - | report c@0 none, scroll c',
		'input-value-changed/cleared':
			'open "" value=[Banana Cherry] [a b*@1/none c d] pending=item-press(close) pointer | - | report b@1 none, scroll b',
		'input-value-input-changed': 'open "Ch" value=[Banana Cherry] [c] pending=item-press(close) pointer | - | -',
		'input-value-input-changed/same':
			'open "Banana" value=[Banana Cherry] [b] pending=item-press(close) pointer | - | -',
		'input-edited':
			'open "ch" value=[Banana Cherry] [c] pending=item-press(close) query-changed pointer | - | input "ch" input-change',
		'input-edited/autofill':
			'open "ch" value=[Banana Cherry] [c] pending=item-press(close) query-changed pointer | - | input "ch" input-change',
		'input-edited/empty':
			'open "" value=[Banana Cherry] [a b c d] pending=item-press(close) query-changed pointer | - | input "" input-change',
		'input-edited/empty-no-click-open':
			'open "" value=[Banana Cherry] [a b c d] pending=item-press(close) query-changed pointer | - | input "" input-change, close input-clear',
		'input-edited/composing':
			'open "a" value=[Banana Cherry] [a b d] pending=item-press(close) query-changed pointer | - | -',
		'input-edited/read-only': 'same | - | -',
		'composition-ended':
			'open "ch" value=[Banana Cherry] [c] pending=item-press(close) query-changed pointer | - | input "ch" input-change',
		'key-pressed':
			'open "a" value=[Banana Cherry] [a*@0/keyboard b d] pending=item-press(close) query-changed keyboard | handled | report a@0 keyboard, scroll a',
		'key-pressed/up':
			'open "a" value=[Banana Cherry] [a b d*@2/keyboard] pending=item-press(close) query-changed keyboard | handled | report d@2 keyboard, scroll d',
		'key-pressed/enter': 'same | - | close none',
		'key-pressed/space': 'same | - | -',
		'key-pressed/escape': 'same | - | -',
		'key-pressed/backspace': 'same | - | -',
		'key-pressed/home': 'same | consumed | caret start',
		'key-pressed/end': 'same | consumed | caret end',
		'key-pressed/character': 'same | - | -',
		'key-pressed/shift-arrow': 'same | - | -',
		'key-pressed/composing': 'same | - | -',
		'key-pressed/read-only-enter': 'same | - | -',
		'input-registered':
			'open "" value=[Banana Cherry] [a b*@1/none c d] pending=item-press(close) in-popup pointer | - | input "" none, report b@1 none, scroll b',
		'input-registered/given':
			'open "a" value=[Banana Cherry] [a b d] pending=item-press(close) query-changed in-popup pointer | - | -',
		'input-registered/seeded':
			'open "a" value=[Banana Cherry] [a b d] pending=item-press(close) query-changed in-popup pointer | - | -',
		'input-registered/beside': 'same | - | -',
		'input-pressed': 'open "a" value=[Banana Cherry] [a b d] pending=item-press(close) query-changed pointer | - | -',
		'input-pressed/no-click-open':
			'open "a" value=[Banana Cherry] [a b d] pending=item-press(close) query-changed pointer | - | -',
		'input-pressed/disabled': 'same | - | -',
		'trigger-pressed': 'same | - | focus input',
		'trigger-pressed/read-only': 'same | - | -',
		'item-hovered': 'open "a" value=[Banana Cherry] [a b d] pending=item-press(close) query-changed pointer | - | -',
		'item-hovered/still': 'same | - | -',
		'item-hovered/off':
			'open "a" value=[Banana Cherry] [a b d] pending=item-press(close) query-changed pointer | - | -',
		'items-left': 'same | - | -',
		'items-left/touch': 'same | - | -',
		'item-pressed':
			'open "a" value=[Banana Cherry] [a b d] pending=item-press(close) query-changed pointer | - | propose [Banana] item-press, close item-press',
		'item-pressed/disabled-item': 'same | consumed | -',
		'item-pressed/read-only': 'same | - | -',
		'list-enter-pressed': 'same | - | -',
		'hidden-input-autofilled': 'same | - | -',
		'hidden-input-focused': 'same | - | forward focus input-or-trigger',
		'clear-pressed':
			'open "" value=[Banana Cherry] [a b*@1/none c d] pending=clear-press pointer | - | input "" clear-press, propose [] clear-press, focus input, report b@1 none, scroll b',
		'clear-pressed/disabled': 'same | - | -',
		'chip-remove-pressed':
			'open "a" value=[Banana Cherry] [a b d] pending=chip-remove-press query-changed pointer | stopped | propose [Cherry] chip-remove-press, focus input',
		'chip-remove-pressed/missing': 'same | - | -',
		'chip-remove-pressed/read-only': 'same | - | -',
		'chip-remove-pressed/disabled': 'same | - | -',
		'chip-remove-pressed/keyboard':
			'open "a" value=[Banana Cherry] [a b d] pending=chip-remove-press query-changed pointer | consumed | propose [Cherry] chip-remove-press, focus input',
		'popup-opened': 'same | - | -',
		'popup-opened/keyboard': 'same | - | -',
		'popup-closed':
			'closing "a" value=[Banana Cherry] [a b d] pending=item-press(close) query-changed close-query="a" | - | -',
		'popup-hidden': 'same | - | -',
		destroyed: 'destroyed | - | -',
	},
};
