import type { ColumnName } from './brn-combobox-table-columns.test';

export const OPEN_LIST_RENDERED_ROWS: Record<'open/list-rendered', Record<ColumnName, string>> = {
	'open/list-rendered': {
		'item-added': 'open "Banana" value=Banana [a b*@1/none c d e] list-rendering pointer | - | await list render',
		'item-added/first':
			'open "Banana" value=Banana [e a b*@2/none c d] list-rendering pointer | - | report b@2 none, scroll b, await list render',
		'item-changed': 'open "Banana" value=Banana [a b*@1/none c d] list-rendering pointer | - | await list render',
		'item-changed/unknown': 'same | - | -',
		'item-removed': 'open "Banana" value=Banana [a c d] list-rendered pointer | - | report none@-1 none',
		'item-removed/unknown': 'same | - | -',
		'matching-changed': 'open "Banana" value=Banana [a b*@1/none c d] list-rendered pointer | - | -',
		'auto-highlight-changed': 'open "Banana" value=Banana [a b*@1/none c d] list-rendered pointer | - | -',
		'auto-highlight-changed/when-filtered':
			'open "Banana" value=Banana [a b*@1/none c d] list-rendered pointer | - | -',
		'auto-highlight-changed/always': 'open "Banana" value=Banana [a b*@1/none c d] list-rendered pointer | - | -',
		'labels-changed':
			'open "Blueberry" value=Banana [b*@0/none] list-rendering pointer | - | input "Blueberry" none, await list render',
		'collection-changed': 'open "Banana" value=Banana [a b*@1/none c d] list-rendering pointer | - | await list render',
		'value-changed':
			'open "Cherry" value=Cherry [a b c d] list-rendered pointer | - | input "Cherry" none, report none@-1 none',
		'value-changed/echo': 'same | - | -',
		'value-changed/given': 'open "Banana" value=Cherry [b] list-rendered pointer | - | report none@-1 none',
		'value-changed/other-mode': 'same | - | -',
		'value-changed/answer-to-clear':
			'open "" value=null [a b c d] list-rendered pointer | - | input "" none, report none@-1 none',
		'value-changed/answer-to-pick': 'same | - | -',
		'value-changed/multiple': 'same | - | -',
		'mode-changed':
			'open "" value=[Banana] [a b*@1/none c d] user-query list-rendered pointer | - | input "" none, report b@0 none, scroll b, report b@1 none, scroll b',
		'mode-changed/single':
			'open "Cherry" value=Cherry [a b*@1/none c d] list-rendered pointer | - | input "Cherry" none, report b@0 none, scroll b, report b@1 none, scroll b',
		'value-settled': 'same | - | -',
		'value-settled/refused': 'same | - | -',
		'input-value-changed':
			'open "ch" value=Banana [c] user-query asks-highlight list-rendered pointer query-changed | - | report none@-1 none',
		'input-value-changed/auto':
			'open "ch" value=Banana [c*@0/none] user-query asks-highlight list-rendered pointer query-changed | - | report c@0 none, scroll c',
		'input-value-changed/cleared': 'open "" value=Banana [a b*@1/none c d] list-rendered pointer | - | -',
		'input-value-seeded': 'open "an" value=Banana [b*@0/none] list-rendered pointer | - | report b@0 none, scroll b',
		'input-value-input-changed':
			'open "Ch" value=Banana [c] list-rendered pointer query-changed | - | report none@-1 none',
		'input-value-input-changed/same': 'same | - | -',
		'input-edited':
			'open "ch" value=Banana [c] user-query asks-highlight list-rendered pointer query-changed | - | input "ch" input-change, reset scroll, report none@-1 none',
		'input-edited/autofill':
			'open "ch" value=Banana [c] list-rendered pointer query-changed | - | input "ch" input-change, report none@-1 none',
		'input-edited/empty':
			'open "" value=Banana [a b*@1/none c d] pending=input-clear list-rendered pointer | - | input "" input-change, reset scroll, propose null input-clear by input',
		'input-edited/empty-no-click-open':
			'open "" value=Banana [a b*@1/none c d] pending=input-clear list-rendered pointer | - | input "" input-change, reset scroll, propose null input-clear by input, close input-clear',
		'input-edited/composing':
			'open "Banana" value=Banana [a b c d] asks-highlight list-rendered pointer | - | report none@-1 none',
		'input-edited/read-only': 'same | - | -',
		'composition-ended':
			'open "ch" value=Banana [c] user-query asks-highlight list-rendered pointer query-changed | - | input "ch" input-change, reset scroll, report none@-1 none',
		'key-pressed':
			'open "Banana" value=Banana [a b c*@2/keyboard d] list-rendered keyboard | handled | report c@2 keyboard, scroll c',
		'key-pressed/up':
			'open "Banana" value=Banana [a*@0/keyboard b c d] list-rendered keyboard | handled | report a@0 keyboard, scroll a',
		'key-pressed/enter':
			'open "Banana" value=Banana [a b*@1/none c d] list-rendered pointer clicking=b/key | consumed | press highlighted',
		'key-pressed/space': 'same | - | -',
		'key-pressed/escape': 'same | - | -',
		'key-pressed/backspace': 'same | - | -',
		'key-pressed/backspace-first-chip': 'same | - | -',
		'key-pressed/backspace-stale-chips': 'same | - | -',
		'key-pressed/home': 'same | consumed | caret start',
		'key-pressed/end': 'same | consumed | caret end',
		'key-pressed/page-down': 'same | - | -',
		'key-pressed/skip-disabled':
			'open "Banana" value=Banana [a*@0/keyboard b c d] list-rendered keyboard | handled | report a@0 keyboard, scroll a',
		'key-pressed/jump-home':
			'open "Banana" value=Banana [a*@0/keyboard b c d] list-rendered keyboard | handled | report a@0 keyboard, scroll a',
		'key-pressed/jump-end':
			'open "Banana" value=Banana [a b c*@2/keyboard d] list-rendered keyboard | handled | report c@2 keyboard, scroll c',
		'key-pressed/jump-page-up':
			'open "Banana" value=Banana [a*@0/keyboard b c d] list-rendered keyboard | handled | report a@0 keyboard, scroll a',
		'key-pressed/jump-page-down':
			'open "Banana" value=Banana [a b c d*@3/keyboard] list-rendered keyboard | handled | report d@3 keyboard, scroll d',
		'key-pressed/page-up': 'same | - | -',
		'key-pressed/jump-shift-end': 'same | - | -',
		'key-pressed/jump-composing': 'same | - | -',
		'key-pressed/jump-disabled': 'same | - | -',
		'key-pressed/jump-read-only':
			'open "Banana" value=Banana [a b c d*@3/keyboard] list-rendered keyboard | handled | report d@3 keyboard, scroll d',
		'key-pressed/character': 'same | - | -',
		'key-pressed/shift-arrow': 'same | - | -',
		'key-pressed/composing': 'same | - | -',
		'key-pressed/read-only-enter': 'same | consumed | -',
		'key-pressed/read-only-arrow':
			'open "Banana" value=Banana [a b c*@2/keyboard d] list-rendered keyboard | handled | report c@2 keyboard, scroll c',
		'key-pressed/toward-chips': 'same | - | -',
		'input-registered':
			'open "" value=Banana [a b*@1/none c d] hidden-in-popup in-popup list-rendered pointer | - | input "" none, rename triggers',
		'input-registered/given':
			'open "Banana" value=Banana [a b*@1/none c d] seeded in-popup list-rendered pointer | - | rename triggers',
		'input-registered/seeded':
			'open "Banana" value=Banana [a b*@1/none c d] seeded in-popup list-rendered pointer | - | rename triggers',
		'input-registered/beside': 'same | - | -',
		'input-pressed': 'open "Banana" value=Banana [a b*@1/none c d] list-rendered pointer | - | -',
		'input-pressed/no-click-open': 'open "Banana" value=Banana [a b*@1/none c d] list-rendered pointer | - | -',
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
			'open "Banana" value=Banana [a b*@1/none c d] forced list-rendered pointer | - | keep mounted true',
		'trigger-approached/mousedown':
			'open "Banana" value=Banana [a b*@1/none c d] forced list-rendered pointer | - | keep mounted true',
		'trigger-approached/disabled': 'same | - | -',
		'item-hovered': 'open "Banana" value=Banana [a b c*@2/pointer d] list-rendered pointer | - | report c@2 pointer',
		'item-hovered/still': 'same | - | -',
		'item-hovered/off': 'open "Banana" value=Banana [a b*@1/none c d] list-rendered pointer | - | -',
		'items-left': 'open "Banana" value=Banana [a b c d] list-rendered pointer | - | report none@-1 pointer',
		'items-left/touch': 'same | - | -',
		'item-pressed':
			'open "Banana" value=Banana [a b*@1/none c d] pending=item-press(close) list-rendered pointer | - | propose Cherry item-press by click, item-press-close click',
		'item-pressed/highlighted':
			'open "Banana" value=Banana [a b*@1/none c d] pending=item-press(close) list-rendered pointer | - | propose Banana item-press by click, item-press-close click',
		'item-pressed/disabled-item': 'same | consumed | -',
		'item-pressed/read-only': 'same | - | -',
		'item-link-pressed': 'same | - | item-press-close click',
		'item-link-pressed/page': 'same | - | -',
		'item-link-pressed/skips-item-pressed': 'same | - | item-press-close click',
		'list-enter-pressed':
			'open "Banana" value=Banana [a b*@1/none c d] list-rendered pointer clicking=b/enter | consumed | press highlighted',
		'hidden-input-autofilled':
			'open "Banana" value=Banana [a b*@1/none c d] pending=none forced list-rendered pointer | - | keep mounted true, propose Cherry none by input',
		'hidden-input-autofilled/in-collection':
			'open "Banana" value=Banana [a b*@1/none c d] pending=none list-rendered pointer | - | propose Elderberry none by input',
		'hidden-input-focused': 'same | - | forward focus input-or-trigger',
		'clear-pressed':
			'open "" value=Banana [a b*@1/none c d] pending=clear-press list-rendered pointer | - | report none@-1 pointer, input "" clear-press, propose null clear-press by click, focus input, report b@1 none, scroll b',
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
		'list-rendered': 'same | - | -',
		'list-removed': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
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
		'popup-closed': 'closing "Banana" value=Banana [a b*@1/none c d] list-rendered untouched="" | - | -',
		'popup-hidden': 'same | - | -',
		destroyed: 'destroyed | - | -',
	},
};
