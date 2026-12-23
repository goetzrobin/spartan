import type { ColumnName } from './brn-combobox-table-columns.test';

export const OPEN_IN_POPUP_CHANGED_ROWS: Record<'open/in-popup-changed', Record<ColumnName, string>> = {
	'open/in-popup-changed': {
		'item-added': 'open "an" value=Banana [b] user-query in-popup asks-highlight pointer query-changed | - | -',
		'item-added/first': 'open "an" value=Banana [b] user-query in-popup asks-highlight pointer query-changed | - | -',
		'item-changed': 'open "an" value=Banana [b] user-query in-popup asks-highlight pointer query-changed | - | -',
		'item-changed/unknown': 'same | - | -',
		'item-removed': 'open "an" value=Banana [] user-query in-popup asks-highlight pointer query-changed | - | -',
		'item-removed/unknown': 'same | - | -',
		'matching-changed': 'open "an" value=Banana [b] user-query in-popup asks-highlight pointer query-changed | - | -',
		'auto-highlight-changed': 'open "an" value=Banana [b] user-query in-popup pointer query-changed | - | -',
		'auto-highlight-changed/when-filtered':
			'open "an" value=Banana [b*@0/none] user-query in-popup asks-highlight pointer query-changed | - | report b@0 none, scroll b',
		'auto-highlight-changed/always':
			'open "an" value=Banana [b*@0/none] user-query in-popup asks-highlight pointer query-changed | - | report b@0 none, scroll b',
		'labels-changed': 'open "an" value=Banana [] user-query in-popup asks-highlight pointer query-changed | - | -',
		'collection-changed': 'open "an" value=Banana [] user-query in-popup asks-highlight pointer query-changed | - | -',
		'value-changed': 'open "an" value=Cherry [b] user-query in-popup asks-highlight pointer query-changed | - | -',
		'value-changed/echo': 'same | - | -',
		'value-changed/given':
			'open "an" value=Cherry [b] user-query in-popup asks-highlight pointer query-changed | - | -',
		'value-changed/other-mode': 'same | - | -',
		'value-changed/answer-to-clear':
			'open "an" value=null [b] user-query in-popup asks-highlight pointer query-changed | - | -',
		'value-changed/answer-to-pick': 'same | - | -',
		'value-changed/multiple': 'same | - | -',
		'mode-changed':
			'open "" value=[Banana] [a b*@1/none c d] hidden-in-popup in-popup pointer query-changed | - | input "" none, report b@1 none, scroll b',
		'mode-changed/single':
			'open "an" value=Cherry [b] hidden-in-popup in-popup asks-highlight pointer query-changed | - | -',
		'value-settled': 'same | - | -',
		'value-settled/refused': 'same | - | -',
		'input-value-changed':
			'open "ch" value=Banana [c] user-query in-popup asks-highlight pointer query-changed | - | -',
		'input-value-changed/auto':
			'open "ch" value=Banana [c*@0/none] user-query in-popup asks-highlight pointer query-changed | - | report c@0 none, scroll c',
		'input-value-changed/cleared':
			'open "" value=Banana [a b*@1/none c d] hidden-in-popup in-popup pointer query-changed | - | report b@1 none, scroll b',
		'input-value-seeded': 'open "an" value=Banana [b] user-query in-popup asks-highlight pointer | - | -',
		'input-value-input-changed':
			'open "Ch" value=Banana [c] hidden-in-popup in-popup asks-highlight pointer query-changed | - | -',
		'input-value-input-changed/same':
			'open "Banana" value=Banana [a b c d] hidden-in-popup in-popup asks-highlight pointer query-changed | - | -',
		'input-edited':
			'open "ch" value=Banana [c] user-query in-popup asks-highlight pointer query-changed | - | input "ch" input-change, reset scroll',
		'input-edited/autofill':
			'open "ch" value=Banana [c] user-query in-popup asks-highlight pointer query-changed | - | input "ch" input-change',
		'input-edited/empty':
			'open "" value=Banana [a b*@1/none c d] user-query in-popup pointer query-changed | - | input "" input-change, reset scroll, report b@1 none, scroll b',
		'input-edited/empty-no-click-open':
			'open "" value=Banana [a b*@1/none c d] user-query in-popup pointer query-changed | - | input "" input-change, reset scroll, report b@1 none, scroll b',
		'input-edited/composing':
			'open "an" value=Banana [b] user-query in-popup asks-highlight pointer query-changed | - | -',
		'input-edited/read-only': 'same | - | -',
		'composition-ended':
			'open "ch" value=Banana [c] user-query in-popup asks-highlight pointer query-changed | - | input "ch" input-change, reset scroll',
		'key-pressed':
			'open "an" value=Banana [b*@0/keyboard] user-query in-popup asks-highlight keyboard query-changed | handled | report b@0 keyboard, scroll b',
		'key-pressed/up':
			'open "an" value=Banana [b*@0/keyboard] user-query in-popup asks-highlight keyboard query-changed | handled | report b@0 keyboard, scroll b',
		'key-pressed/enter': 'same | - | close none',
		'key-pressed/space': 'same | - | -',
		'key-pressed/escape': 'same | - | -',
		'key-pressed/backspace': 'same | - | -',
		'key-pressed/backspace-first-chip': 'same | - | -',
		'key-pressed/backspace-stale-chips': 'same | - | -',
		'key-pressed/home': 'same | consumed | caret start',
		'key-pressed/end': 'same | consumed | caret end',
		'key-pressed/page-down': 'same | - | -',
		'key-pressed/skip-disabled':
			'open "an" value=Banana [b*@0/keyboard] user-query in-popup asks-highlight keyboard query-changed | handled | report b@0 keyboard, scroll b',
		'key-pressed/jump-home':
			'open "an" value=Banana [b*@0/keyboard] user-query in-popup asks-highlight keyboard query-changed | handled | report b@0 keyboard, scroll b',
		'key-pressed/jump-end':
			'open "an" value=Banana [b*@0/keyboard] user-query in-popup asks-highlight keyboard query-changed | handled | report b@0 keyboard, scroll b',
		'key-pressed/jump-page-up':
			'open "an" value=Banana [b*@0/keyboard] user-query in-popup asks-highlight keyboard query-changed | handled | report b@0 keyboard, scroll b',
		'key-pressed/jump-page-down':
			'open "an" value=Banana [b*@0/keyboard] user-query in-popup asks-highlight keyboard query-changed | handled | report b@0 keyboard, scroll b',
		'key-pressed/page-up': 'same | - | -',
		'key-pressed/jump-shift-end': 'same | - | -',
		'key-pressed/jump-composing': 'same | - | -',
		'key-pressed/jump-disabled': 'same | - | -',
		'key-pressed/jump-read-only':
			'open "an" value=Banana [b*@0/keyboard] user-query in-popup asks-highlight keyboard query-changed | handled | report b@0 keyboard, scroll b',
		'key-pressed/character': 'same | - | -',
		'key-pressed/shift-arrow': 'same | - | -',
		'key-pressed/composing': 'same | - | -',
		'key-pressed/read-only-enter': 'same | - | -',
		'key-pressed/read-only-arrow':
			'open "an" value=Banana [b*@0/keyboard] user-query in-popup asks-highlight keyboard query-changed | handled | report b@0 keyboard, scroll b',
		'key-pressed/toward-chips': 'same | - | -',
		'input-registered':
			'open "" value=Banana [a b*@1/none c d] hidden-in-popup in-popup pointer query-changed | - | input "" none, report b@1 none, scroll b',
		'input-registered/given': 'same | - | -',
		'input-registered/seeded': 'same | - | -',
		'input-registered/beside':
			'open "Banana" value=Banana [a b c d] asks-highlight pointer query-changed | - | input "Banana" none, rename triggers',
		'input-pressed': 'open "an" value=Banana [b] user-query in-popup asks-highlight pointer query-changed | - | -',
		'input-pressed/no-click-open':
			'open "an" value=Banana [b] user-query in-popup asks-highlight pointer query-changed | - | -',
		'input-pressed/disabled': 'same | - | -',
		'trigger-pressed': 'same | - | focus input',
		'trigger-pressed/read-only': 'same | - | -',
		'input-area-pressed': 'same | handled | focus input',
		'input-area-pressed/no-click-open': 'same | handled | focus input',
		'input-area-pressed/disabled': 'same | handled | -',
		'trigger-key-pressed': 'same | consumed | focus input',
		'trigger-key-pressed/other': 'same | - | -',
		'trigger-key-pressed/disabled': 'same | - | -',
		'trigger-key-pressed/trigger-disabled': 'same | - | -',
		'trigger-approached':
			'open "an" value=Banana [b] user-query in-popup asks-highlight forced pointer query-changed | - | keep mounted true',
		'trigger-approached/mousedown':
			'open "an" value=Banana [b] user-query in-popup asks-highlight forced pointer query-changed | - | keep mounted true',
		'trigger-approached/disabled': 'same | - | -',
		'item-hovered': 'open "an" value=Banana [b] user-query in-popup asks-highlight pointer query-changed | - | -',
		'item-hovered/still': 'same | - | -',
		'item-hovered/off': 'open "an" value=Banana [b] user-query in-popup asks-highlight pointer query-changed | - | -',
		'items-left': 'same | - | -',
		'items-left/touch': 'same | - | -',
		'item-pressed':
			'open "an" value=Banana [b] pending=item-press(close) user-query in-popup asks-highlight pointer query-changed | - | propose Cherry item-press by click, item-press-close click',
		'item-pressed/highlighted':
			'open "an" value=Banana [b] pending=item-press(close) user-query in-popup asks-highlight pointer query-changed | - | propose Banana item-press by click, item-press-close click',
		'item-pressed/disabled-item': 'same | consumed | -',
		'item-pressed/read-only': 'same | - | -',
		'item-link-pressed': 'same | - | item-press-close click',
		'item-link-pressed/page': 'same | - | -',
		'item-link-pressed/skips-item-pressed': 'same | - | item-press-close click',
		'list-enter-pressed': 'same | - | -',
		'hidden-input-autofilled':
			'open "an" value=Banana [b] pending=none user-query in-popup asks-highlight forced pointer query-changed | - | keep mounted true, propose Cherry none by input',
		'hidden-input-autofilled/in-collection':
			'open "an" value=Banana [b] pending=none user-query in-popup asks-highlight pointer query-changed | - | propose Elderberry none by input',
		'hidden-input-focused': 'same | - | forward focus trigger',
		'clear-pressed':
			'open "" value=Banana [a b*@1/none c d] pending=clear-press hidden-in-popup in-popup pointer query-changed | - | input "" clear-press, propose null clear-press by click, focus input, report b@1 none, scroll b',
		'clear-pressed/disabled': 'same | - | -',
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
		'list-rendered':
			'open "an" value=Banana [b] user-query in-popup asks-highlight list-rendered pointer query-changed | - | -',
		'list-removed': 'same | - | -',
		'list-changes-rendered': 'same | - | -',
		'list-changes-rendered/label-match': 'same | - | -',
		'popup-opened': 'same | - | -',
		'popup-opened/keyboard': 'same | - | -',
		'popup-opened/given': 'same | - | -',
		'popup-opened/given-left': 'same | - | -',
		'popup-opened/auto': 'same | - | -',
		'popup-opened/auto-pressed': 'open "an" value=Banana [b] user-query in-popup pointer query-changed | - | -',
		'open-granted': 'same | - | -',
		'open-refused': 'same | - | -',
		'popup-closed': 'closing "an" value=Banana [b] user-query in-popup left="an"/"an" | - | -',
		'popup-hidden': 'open "an" value=Banana [b] user-query in-popup pointer query-changed | - | -',
		destroyed: 'destroyed | - | -',
	},
};
