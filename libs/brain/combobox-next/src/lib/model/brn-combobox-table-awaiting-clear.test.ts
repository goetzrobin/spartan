import type { ColumnName } from './brn-combobox-table-columns.test';

export const AWAITING_CLEAR_ROWS: Record<'open/awaiting-clear', Record<ColumnName, string>> = {
	'open/awaiting-clear': {
		'item-added': 'open "an" value=Banana [b] user-query in-popup typed keyboard awaiting-clear=first | - | -',
		'item-added/first': 'open "an" value=Banana [b] user-query in-popup typed keyboard awaiting-clear=first | - | -',
		'item-changed': 'open "an" value=Banana [b] user-query in-popup typed keyboard awaiting-clear=first | - | -',
		'item-changed/unknown': 'same | - | -',
		'item-removed': 'open "an" value=Banana [] user-query in-popup typed keyboard awaiting-clear=first | - | -',
		'item-removed/unknown': 'same | - | -',
		'matching-changed': 'open "an" value=Banana [b] user-query in-popup typed keyboard awaiting-clear=first | - | -',
		'auto-highlight-changed':
			'open "an" value=Banana [b] user-query in-popup typed keyboard awaiting-clear=first | - | -',
		'auto-highlight-changed/when-filtered':
			'open "an" value=Banana [b] user-query in-popup typed keyboard awaiting-clear=first | - | -',
		'auto-highlight-changed/always':
			'open "an" value=Banana [b*@0/none] user-query in-popup typed keyboard awaiting-clear=first | - | report b@0 none, scroll b',
		'labels-changed': 'open "an" value=Banana [] user-query in-popup typed keyboard awaiting-clear=first | - | -',
		'collection-changed': 'open "an" value=Banana [] user-query in-popup typed keyboard awaiting-clear=first | - | -',
		'value-changed': 'open "an" value=Cherry [b] user-query in-popup typed keyboard | - | -',
		'value-changed/echo': 'open "an" value=Banana [b] user-query in-popup typed keyboard | - | -',
		'value-changed/given': 'open "an" value=Cherry [b] user-query in-popup typed keyboard | - | -',
		'value-changed/other-mode': 'open "an" value=Banana [b] user-query in-popup typed keyboard | - | -',
		'value-changed/answer-to-clear': 'open "an" value=null [b] user-query in-popup typed keyboard | - | -',
		'value-changed/answer-to-pick': 'open "an" value=Banana [b] user-query in-popup typed keyboard | - | -',
		'value-changed/multiple': 'open "an" value=Banana [b] user-query in-popup typed keyboard | - | -',
		'mode-changed':
			'open "" value=[Banana] [a b*@1/none c d] hidden-in-popup in-popup keyboard | - | input "" none, report b@1 none, scroll b',
		'mode-changed/single': 'open "an" value=Cherry [b] hidden-in-popup in-popup typed keyboard | - | -',
		'value-settled': 'same | - | -',
		'value-settled/refused': 'same | - | -',
		'input-value-changed': 'open "ch" value=Banana [c] user-query in-popup typed keyboard query-changed | - | -',
		'input-value-changed/auto':
			'open "ch" value=Banana [c*@0/none] user-query in-popup asks-highlight keyboard query-changed | - | report c@0 none, scroll c',
		'input-value-changed/cleared':
			'open "" value=Banana [a b*@1/none c d] hidden-in-popup in-popup keyboard | - | report b@1 none, scroll b',
		'input-value-seeded': 'open "an" value=Banana [b] user-query in-popup typed keyboard awaiting-clear=first | - | -',
		'input-value-input-changed':
			'open "Ch" value=Banana [c*@0/keyboard] hidden-in-popup in-popup typed keyboard query-changed | - | report c@0 keyboard, scroll c',
		'input-value-input-changed/same':
			'open "Banana" value=Banana [a b*@1/none c d] hidden-in-popup in-popup typed keyboard query-changed | - | report b@1 none, scroll b',
		'input-edited':
			'open "ch" value=Banana [c] user-query in-popup typed keyboard query-changed | - | input "ch" input-change, reset scroll',
		'input-edited/autofill':
			'open "ch" value=Banana [c] user-query in-popup typed keyboard query-changed | - | input "ch" input-change',
		'input-edited/empty':
			'open "" value=Banana [a b*@1/none c d] user-query in-popup keyboard | - | input "" input-change, reset scroll, report b@1 none, scroll b',
		'input-edited/empty-no-click-open':
			'open "" value=Banana [a b*@1/none c d] user-query in-popup keyboard | - | input "" input-change, reset scroll, report b@1 none, scroll b',
		'input-edited/composing': 'open "an" value=Banana [b] user-query in-popup typed keyboard | - | -',
		'input-edited/read-only': 'open "an" value=Banana [b] user-query in-popup typed keyboard | - | -',
		'composition-ended':
			'open "ch" value=Banana [c] user-query in-popup typed keyboard query-changed | - | input "ch" input-change, reset scroll',
		'key-pressed':
			'open "an" value=Banana [b*@0/keyboard] user-query in-popup typed keyboard | handled | report b@0 keyboard, scroll b',
		'key-pressed/up':
			'open "an" value=Banana [b*@0/keyboard] user-query in-popup typed keyboard | handled | report b@0 keyboard, scroll b',
		'key-pressed/enter': 'open "an" value=Banana [b] user-query in-popup typed keyboard | - | close none',
		'key-pressed/space': 'open "an" value=Banana [b] user-query in-popup typed keyboard | - | -',
		'key-pressed/escape': 'open "an" value=Banana [b] user-query in-popup typed keyboard | - | -',
		'key-pressed/backspace': 'open "an" value=Banana [b] user-query in-popup typed keyboard | - | -',
		'key-pressed/backspace-first-chip': 'open "an" value=Banana [b] user-query in-popup typed keyboard | - | -',
		'key-pressed/backspace-stale-chips': 'open "an" value=Banana [b] user-query in-popup typed keyboard | - | -',
		'key-pressed/home': 'open "an" value=Banana [b] user-query in-popup typed keyboard | consumed | caret start',
		'key-pressed/end': 'open "an" value=Banana [b] user-query in-popup typed keyboard | consumed | caret end',
		'key-pressed/page-down': 'open "an" value=Banana [b] user-query in-popup typed keyboard | - | -',
		'key-pressed/skip-disabled':
			'open "an" value=Banana [b*@0/keyboard] user-query in-popup typed keyboard | handled | report b@0 keyboard, scroll b',
		'key-pressed/jump-home':
			'open "an" value=Banana [b*@0/keyboard] user-query in-popup typed keyboard | handled | report b@0 keyboard, scroll b',
		'key-pressed/jump-end':
			'open "an" value=Banana [b*@0/keyboard] user-query in-popup typed keyboard | handled | report b@0 keyboard, scroll b',
		'key-pressed/jump-page-up':
			'open "an" value=Banana [b*@0/keyboard] user-query in-popup typed keyboard | handled | report b@0 keyboard, scroll b',
		'key-pressed/jump-page-down':
			'open "an" value=Banana [b*@0/keyboard] user-query in-popup typed keyboard | handled | report b@0 keyboard, scroll b',
		'key-pressed/page-up': 'open "an" value=Banana [b] user-query in-popup typed keyboard | - | -',
		'key-pressed/jump-shift-end': 'open "an" value=Banana [b] user-query in-popup typed keyboard | - | -',
		'key-pressed/jump-composing': 'open "an" value=Banana [b] user-query in-popup typed keyboard | - | -',
		'key-pressed/jump-disabled': 'open "an" value=Banana [b] user-query in-popup typed keyboard | - | -',
		'key-pressed/jump-read-only':
			'open "an" value=Banana [b*@0/keyboard] user-query in-popup typed keyboard | handled | report b@0 keyboard, scroll b',
		'key-pressed/character': 'open "an" value=Banana [b] user-query in-popup typed keyboard | - | -',
		'key-pressed/shift-arrow': 'open "an" value=Banana [b] user-query in-popup typed keyboard | - | -',
		'key-pressed/composing': 'open "an" value=Banana [b] user-query in-popup typed keyboard | - | -',
		'key-pressed/read-only-enter': 'open "an" value=Banana [b] user-query in-popup typed keyboard | - | -',
		'key-pressed/read-only-arrow':
			'open "an" value=Banana [b*@0/keyboard] user-query in-popup typed keyboard | handled | report b@0 keyboard, scroll b',
		'key-pressed/toward-chips': 'open "an" value=Banana [b] user-query in-popup typed keyboard | - | -',
		'input-registered':
			'open "" value=Banana [a b*@1/none c d] hidden-in-popup in-popup keyboard | - | input "" none, report b@1 none, scroll b',
		'input-registered/given': 'same | - | -',
		'input-registered/seeded': 'same | - | -',
		'input-registered/beside':
			'open "Banana" value=Banana [a b*@1/none c d] typed keyboard | - | input "Banana" none, rename triggers, report b@1 none, scroll b',
		'input-pressed': 'open "an" value=Banana [b] user-query in-popup typed pointer | - | -',
		'input-pressed/no-click-open': 'open "an" value=Banana [b] user-query in-popup typed pointer | - | -',
		'input-pressed/disabled': 'open "an" value=Banana [b] user-query in-popup typed keyboard | - | -',
		'trigger-pressed': 'open "an" value=Banana [b] user-query in-popup typed keyboard | - | focus input',
		'trigger-pressed/read-only': 'open "an" value=Banana [b] user-query in-popup typed keyboard | - | -',
		'input-area-pressed': 'open "an" value=Banana [b] user-query in-popup typed keyboard | handled | focus input',
		'input-area-pressed/no-click-open':
			'open "an" value=Banana [b] user-query in-popup typed keyboard | handled | focus input',
		'input-area-pressed/disabled': 'open "an" value=Banana [b] user-query in-popup typed keyboard | handled | -',
		'trigger-key-pressed': 'open "an" value=Banana [b] user-query in-popup typed keyboard | consumed | focus input',
		'trigger-key-pressed/other': 'open "an" value=Banana [b] user-query in-popup typed keyboard | - | -',
		'trigger-key-pressed/disabled': 'open "an" value=Banana [b] user-query in-popup typed keyboard | - | -',
		'trigger-key-pressed/trigger-disabled': 'open "an" value=Banana [b] user-query in-popup typed keyboard | - | -',
		'trigger-approached':
			'open "an" value=Banana [b] user-query in-popup typed forced keyboard awaiting-clear=first | - | keep mounted true',
		'trigger-approached/mousedown':
			'open "an" value=Banana [b] user-query in-popup typed forced keyboard awaiting-clear=first | - | keep mounted true',
		'trigger-approached/disabled': 'same | - | -',
		'item-hovered': 'open "an" value=Banana [b] user-query in-popup typed pointer awaiting-clear=first | - | -',
		'item-hovered/still': 'same | - | -',
		'item-hovered/off': 'open "an" value=Banana [b] user-query in-popup typed pointer awaiting-clear=first | - | -',
		'items-left': 'same | - | -',
		'items-left/touch': 'same | - | -',
		'item-pressed':
			'open "an" value=Banana [b] pending=item-press(close) user-query in-popup typed keyboard | - | propose Cherry item-press by click, item-press-close click',
		'item-pressed/highlighted':
			'open "an" value=Banana [b] pending=item-press(close) user-query in-popup typed keyboard | - | propose Banana item-press by click, item-press-close click',
		'item-pressed/disabled-item': 'open "an" value=Banana [b] user-query in-popup typed keyboard | consumed | -',
		'item-pressed/read-only': 'open "an" value=Banana [b] user-query in-popup typed keyboard | - | -',
		'item-link-pressed': 'open "an" value=Banana [b] user-query in-popup typed keyboard | - | item-press-close click',
		'item-link-pressed/page': 'open "an" value=Banana [b] user-query in-popup typed keyboard | - | -',
		'item-link-pressed/skips-item-pressed':
			'open "an" value=Banana [b] user-query in-popup typed keyboard | - | item-press-close click',
		'list-enter-pressed': 'open "an" value=Banana [b] user-query in-popup typed keyboard | - | -',
		'hidden-input-autofilled':
			'open "an" value=Banana [b] pending=none user-query in-popup typed forced keyboard | - | keep mounted true, propose Cherry none by input',
		'hidden-input-autofilled/in-collection':
			'open "an" value=Banana [b] pending=none user-query in-popup typed keyboard | - | propose Elderberry none by input',
		'hidden-input-focused': 'same | - | forward focus trigger',
		'clear-pressed':
			'open "" value=Banana [a b*@1/none c d] pending=clear-press hidden-in-popup in-popup keyboard | - | input "" clear-press, propose null clear-press by click, focus input, report b@1 none, scroll b',
		'clear-pressed/disabled': 'open "an" value=Banana [b] user-query in-popup typed keyboard | - | -',
		'chip-remove-pressed': 'open "an" value=Banana [b] user-query in-popup typed keyboard | - | -',
		'chip-remove-pressed/missing': 'open "an" value=Banana [b] user-query in-popup typed keyboard | - | -',
		'chip-remove-pressed/read-only': 'open "an" value=Banana [b] user-query in-popup typed keyboard | - | -',
		'chip-remove-pressed/disabled': 'open "an" value=Banana [b] user-query in-popup typed keyboard | - | -',
		'chip-remove-pressed/keyboard': 'open "an" value=Banana [b] user-query in-popup typed keyboard | - | -',
		'chip-key-pressed': 'open "an" value=Banana [b] user-query in-popup typed keyboard | handled | focus chip 0',
		'chip-key-pressed/past-last':
			'open "an" value=Banana [b] user-query in-popup typed keyboard | handled | focus input',
		'chip-key-pressed/remove':
			'open "an" value=Banana [b] user-query in-popup typed keyboard | consumed | focus chip 1',
		'chip-key-pressed/open': 'open "an" value=Banana [b] user-query in-popup typed keyboard | consumed | focus input',
		'chip-key-pressed/character': 'open "an" value=Banana [b] user-query in-popup typed keyboard | - | focus input',
		'chip-key-pressed/read-only': 'open "an" value=Banana [b] user-query in-popup typed keyboard | - | -',
		'list-rendered':
			'open "an" value=Banana [b] user-query in-popup typed list-rendered keyboard awaiting-clear=first | - | -',
		'list-removed': 'same | - | -',
		'list-changes-rendered': 'same | - | -',
		'list-changes-rendered/label-match': 'same | - | -',
		'popup-opened': 'same | - | -',
		'popup-opened/keyboard': 'same | - | -',
		'popup-opened/given': 'same | - | -',
		'popup-opened/given-left': 'same | - | -',
		'popup-opened/auto': 'same | - | -',
		'popup-opened/auto-pressed': 'same | - | -',
		'open-granted': 'same | - | -',
		'open-refused': 'same | - | -',
		'popup-closed': 'closing "an" value=Banana [b] user-query in-popup typed untouched="an" | - | -',
		'popup-hidden': 'open "an" value=Banana [b] user-query in-popup keyboard awaiting-clear=first | - | -',
		destroyed: 'destroyed | - | -',
	},
};
