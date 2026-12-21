import type { ColumnName } from './brn-combobox-table-columns.test';

export const PICKING_ROWS: Record<'open/picking', Record<ColumnName, string>> = {
	'open/picking': {
		'item-added': 'open "Banana" value=Banana [a b*@1/none c d e] pointer clicking=b/key | - | -',
		'item-added/first':
			'open "Banana" value=Banana [e a b*@2/none c d] pointer clicking=b/key | - | report b@2 none, scroll b',
		'item-changed': 'open "Banana" value=Banana [a b*@1/none c d] pointer clicking=b/key | - | -',
		'item-changed/unknown': 'same | - | -',
		'item-removed': 'open "Banana" value=Banana [a c d] pointer | - | report none@-1 none',
		'item-removed/unknown': 'same | - | -',
		'matching-changed': 'open "Banana" value=Banana [a b*@1/none c d] pointer clicking=b/key | - | -',
		'labels-changed': 'open "Blueberry" value=Banana [b*@0/none] pointer clicking=b/key | - | input "Blueberry" none',
		'value-changed':
			'open "Cherry" value=Cherry [a b c d] pointer clicking=b/key | - | input "Cherry" none, report none@-1 none',
		'value-changed/echo': 'same | - | -',
		'value-changed/given': 'open "Banana" value=Cherry [b] pointer clicking=b/key | - | report none@-1 none',
		'value-changed/other-mode': 'same | - | -',
		'value-changed/answer-to-clear':
			'open "" value=null [a b c d] pointer clicking=b/key | - | input "" none, report none@-1 none',
		'value-changed/answer-to-pick': 'same | - | -',
		'value-changed/multiple': 'same | - | -',
		'mode-changed':
			'open "" value=[Banana] [a b*@1/none c d] user-query pointer clicking=b/key | - | input "" none, report b@0 none, scroll b, report b@1 none, scroll b',
		'mode-changed/single':
			'open "Cherry" value=Cherry [a b*@1/none c d] pointer clicking=b/key | - | input "Cherry" none, report b@0 none, scroll b, report b@1 none, scroll b',
		'value-settled': 'same | - | -',
		'value-settled/refused': 'same | - | -',
		'input-value-changed': 'open "ch" value=Banana [c] user-query pointer clicking=b/key | - | report none@-1 none',
		'input-value-changed/auto':
			'open "ch" value=Banana [c*@0/none] user-query pointer clicking=b/key | - | report c@0 none, scroll c',
		'input-value-changed/cleared': 'open "" value=Banana [a b*@1/none c d] pointer clicking=b/key | - | -',
		'input-value-input-changed': 'open "Ch" value=Banana [c] pointer clicking=b/key | - | report none@-1 none',
		'input-value-input-changed/same': 'same | - | -',
		'input-edited': 'open "ch" value=Banana [c] user-query pointer | - | input "ch" input-change, report none@-1 none',
		'input-edited/autofill': 'open "ch" value=Banana [c] pointer | - | input "ch" input-change, report none@-1 none',
		'input-edited/empty':
			'open "" value=Banana [a b*@1/none c d] pending=input-clear pointer | - | input "" input-change, propose null input-clear',
		'input-edited/empty-no-click-open':
			'open "" value=Banana [a b*@1/none c d] pending=input-clear pointer | - | input "" input-change, propose null input-clear, close input-clear',
		'input-edited/composing': 'open "Banana" value=Banana [a b c d] pointer | - | report none@-1 none',
		'input-edited/read-only': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'composition-ended':
			'open "ch" value=Banana [c] user-query pointer clicking=b/key | - | input "ch" input-change, report none@-1 none',
		'key-pressed':
			'open "Banana" value=Banana [a b c*@2/keyboard d] keyboard | handled | report c@2 keyboard, scroll c',
		'key-pressed/up':
			'open "Banana" value=Banana [a*@0/keyboard b c d] keyboard | handled | report a@0 keyboard, scroll a',
		'key-pressed/enter':
			'open "Banana" value=Banana [a b*@1/none c d] pointer clicking=b/key | consumed | press highlighted',
		'key-pressed/space': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'key-pressed/escape': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'key-pressed/backspace': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'key-pressed/backspace-first-chip': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'key-pressed/backspace-stale-chips': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'key-pressed/home': 'open "Banana" value=Banana [a b*@1/none c d] pointer | consumed | caret start',
		'key-pressed/end': 'open "Banana" value=Banana [a b*@1/none c d] pointer | consumed | caret end',
		'key-pressed/character': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'key-pressed/shift-arrow': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'key-pressed/composing': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'key-pressed/read-only-enter': 'open "Banana" value=Banana [a b*@1/none c d] pointer | consumed | -',
		'key-pressed/read-only-arrow':
			'open "Banana" value=Banana [a b c*@2/keyboard d] keyboard | handled | report c@2 keyboard, scroll c',
		'key-pressed/toward-chips': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'input-registered':
			'open "" value=Banana [a b*@1/none c d] hidden-in-popup in-popup pointer clicking=b/key | - | input "" none, rename triggers',
		'input-registered/given':
			'open "Banana" value=Banana [a b*@1/none c d] seeded in-popup pointer clicking=b/key | - | rename triggers',
		'input-registered/seeded':
			'open "Banana" value=Banana [a b*@1/none c d] seeded in-popup pointer clicking=b/key | - | rename triggers',
		'input-registered/beside': 'same | - | -',
		'input-pressed': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'input-pressed/no-click-open': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'input-pressed/disabled': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'trigger-pressed': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | focus input',
		'trigger-pressed/read-only': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'input-area-pressed': 'same | handled | focus input',
		'input-area-pressed/no-click-open': 'same | handled | focus input',
		'input-area-pressed/disabled': 'same | handled | -',
		'trigger-key-pressed': 'same | consumed | focus input',
		'trigger-key-pressed/other': 'same | - | -',
		'trigger-key-pressed/disabled': 'same | - | -',
		'trigger-key-pressed/trigger-disabled': 'same | - | -',
		'trigger-approached':
			'open "Banana" value=Banana [a b*@1/none c d] forced pointer clicking=b/key | - | keep mounted true',
		'trigger-approached/mousedown':
			'open "Banana" value=Banana [a b*@1/none c d] forced pointer clicking=b/key | - | keep mounted true',
		'trigger-approached/disabled': 'same | - | -',
		'item-hovered': 'open "Banana" value=Banana [a b c*@2/pointer d] pointer | - | report c@2 pointer',
		'item-hovered/still': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'item-hovered/off': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'items-left': 'open "Banana" value=Banana [a b c d] pointer clicking=b/key | - | report none@-1 pointer',
		'items-left/touch': 'same | - | -',
		'item-pressed':
			'open "Banana" value=Banana [a b*@1/none c d] pending=item-press(close) pointer | - | propose Cherry item-press, close item-press',
		'item-pressed/highlighted':
			'open "Banana" value=Banana [a b*@1/none c d] pending=item-press(close) pointer | - | propose Banana item-press, close item-press',
		'item-pressed/disabled-item': 'open "Banana" value=Banana [a b*@1/none c d] pointer | consumed | -',
		'item-pressed/read-only': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'item-link-pressed': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | close item-press',
		'item-link-pressed/page': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'item-link-pressed/skips-item-pressed':
			'open "Banana" value=Banana [a b*@1/none c d] pointer | - | close item-press',
		'list-enter-pressed':
			'open "Banana" value=Banana [a b*@1/none c d] pointer clicking=b/enter | consumed | press highlighted',
		'hidden-input-autofilled':
			'open "Banana" value=Banana [a b*@1/none c d] pending=none forced pointer clicking=b/key | - | keep mounted true, propose Cherry none',
		'hidden-input-focused': 'same | - | forward focus input-or-trigger',
		'clear-pressed':
			'open "" value=Banana [a b*@1/none c d] pending=clear-press pointer | - | report none@-1 pointer, input "" clear-press, propose null clear-press, focus input, report b@1 none, scroll b',
		'clear-pressed/disabled': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'chip-remove-pressed': 'same | - | -',
		'chip-remove-pressed/missing': 'same | - | -',
		'chip-remove-pressed/read-only': 'same | - | -',
		'chip-remove-pressed/disabled': 'same | - | -',
		'chip-remove-pressed/keyboard': 'same | - | -',
		'chip-key-pressed': 'same | handled | focus chip 0',
		'chip-key-pressed/past-last': 'same | handled | focus input',
		'chip-key-pressed/remove': 'same | consumed | focus chip 1',
		'chip-key-pressed/open': 'same | consumed | focus input',
		'chip-key-pressed/character': 'same | - | focus input',
		'chip-key-pressed/read-only': 'same | - | -',
		'popup-opened': 'same | - | -',
		'popup-opened/keyboard': 'same | - | -',
		'popup-closed': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'popup-hidden': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		destroyed: 'destroyed | - | -',
	},
};
