import type { ColumnName } from './brn-combobox-table-columns.test';

export const PICKING_ROWS: Record<'open/picking', Record<ColumnName, string>> = {
	'open/picking': {
		'item-added': 'open "Banana" value=Banana [a b*@1/none c d e] pointer | - | -',
		'item-added/first': 'open "Banana" value=Banana [e a b*@2/none c d] pointer | - | report b@2 none, scroll b',
		'item-changed': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'item-changed/unknown': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'item-removed': 'open "Banana" value=Banana [a c d] pointer | - | report none@-1 none',
		'item-removed/unknown': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'matching-changed': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'auto-highlight-changed': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'auto-highlight-changed/when-filtered': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'auto-highlight-changed/always': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'labels-changed': 'open "Blueberry" value=Banana [b*@0/none] pointer | - | input "Blueberry" none',
		'collection-changed': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'value-changed': 'open "Cherry" value=Cherry [a b c d] pointer | - | input "Cherry" none, report none@-1 none',
		'value-changed/echo': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'value-changed/given': 'open "Banana" value=Cherry [b] pointer | - | report none@-1 none',
		'value-changed/other-mode': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'value-changed/answer-to-clear': 'open "" value=null [a b c d] pointer | - | input "" none, report none@-1 none',
		'value-changed/answer-to-pick': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'value-changed/multiple': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'mode-changed':
			'open "" value=[Banana] [a b*@1/none c d] user-query pointer | - | input "" none, report b@0 none, scroll b, report b@1 none, scroll b',
		'mode-changed/single':
			'open "Cherry" value=Cherry [a b*@1/none c d] pointer | - | input "Cherry" none, report b@0 none, scroll b, report b@1 none, scroll b',
		'value-settled': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'value-settled/refused': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'input-value-changed':
			'open "ch" value=Banana [c] user-query asks-highlight pointer query-changed | - | report none@-1 none',
		'input-value-changed/auto':
			'open "ch" value=Banana [c*@0/none] user-query asks-highlight pointer query-changed | - | report c@0 none, scroll c',
		'input-value-changed/cleared': 'open "" value=Banana [a b*@1/none c d] pointer | - | -',
		'input-value-seeded': 'open "an" value=Banana [b*@0/none] pointer | - | report b@0 none, scroll b',
		'input-value-input-changed': 'open "Ch" value=Banana [c] pointer query-changed | - | report none@-1 none',
		'input-value-input-changed/same': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'input-edited':
			'open "ch" value=Banana [c] user-query asks-highlight pointer query-changed | - | input "ch" input-change, reset scroll, report none@-1 none',
		'input-edited/autofill':
			'open "ch" value=Banana [c] pointer query-changed | - | input "ch" input-change, report none@-1 none',
		'input-edited/empty':
			'open "" value=Banana [a b*@1/none c d] pending=input-clear pointer | - | input "" input-change, reset scroll, propose null input-clear by input',
		'input-edited/empty-no-click-open':
			'open "" value=Banana [a b*@1/none c d] pending=input-clear pointer | - | input "" input-change, reset scroll, propose null input-clear by input, close input-clear',
		'input-edited/composing': 'open "Banana" value=Banana [a b c d] asks-highlight pointer | - | report none@-1 none',
		'input-edited/read-only': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'composition-ended':
			'open "ch" value=Banana [c] user-query asks-highlight pointer query-changed | - | input "ch" input-change, reset scroll, report none@-1 none',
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
		'key-pressed/page-down': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'key-pressed/skip-disabled':
			'open "Banana" value=Banana [a*@0/keyboard b c d] keyboard | handled | report a@0 keyboard, scroll a',
		'key-pressed/jump-home':
			'open "Banana" value=Banana [a*@0/keyboard b c d] keyboard | handled | report a@0 keyboard, scroll a',
		'key-pressed/jump-end':
			'open "Banana" value=Banana [a b c*@2/keyboard d] keyboard | handled | report c@2 keyboard, scroll c',
		'key-pressed/jump-page-up':
			'open "Banana" value=Banana [a*@0/keyboard b c d] keyboard | handled | report a@0 keyboard, scroll a',
		'key-pressed/jump-page-down':
			'open "Banana" value=Banana [a b c d*@3/keyboard] keyboard | handled | report d@3 keyboard, scroll d',
		'key-pressed/page-up': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'key-pressed/jump-shift-end': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'key-pressed/jump-composing': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'key-pressed/jump-disabled': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'key-pressed/jump-read-only':
			'open "Banana" value=Banana [a b c d*@3/keyboard] keyboard | handled | report d@3 keyboard, scroll d',
		'key-pressed/character': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'key-pressed/shift-arrow': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'key-pressed/composing': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'key-pressed/read-only-enter': 'open "Banana" value=Banana [a b*@1/none c d] pointer | consumed | -',
		'key-pressed/read-only-arrow':
			'open "Banana" value=Banana [a b c*@2/keyboard d] keyboard | handled | report c@2 keyboard, scroll c',
		'key-pressed/toward-chips': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'input-registered':
			'open "" value=Banana [a b*@1/none c d] hidden-in-popup in-popup pointer | - | input "" none, rename triggers',
		'input-registered/given':
			'open "Banana" value=Banana [a b*@1/none c d] seeded in-popup pointer | - | rename triggers',
		'input-registered/seeded':
			'open "Banana" value=Banana [a b*@1/none c d] seeded in-popup pointer | - | rename triggers',
		'input-registered/beside': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'input-pressed': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'input-pressed/no-click-open': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'input-pressed/disabled': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'trigger-pressed': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | focus input',
		'trigger-pressed/read-only': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'input-area-pressed': 'open "Banana" value=Banana [a b*@1/none c d] pointer | handled | focus input',
		'input-area-pressed/no-click-open': 'open "Banana" value=Banana [a b*@1/none c d] pointer | handled | focus input',
		'input-area-pressed/disabled': 'open "Banana" value=Banana [a b*@1/none c d] pointer | handled | -',
		'trigger-key-pressed': 'open "Banana" value=Banana [a b*@1/none c d] pointer | consumed | focus input',
		'trigger-key-pressed/other': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'trigger-key-pressed/disabled': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'trigger-key-pressed/trigger-disabled': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'trigger-approached': 'open "Banana" value=Banana [a b*@1/none c d] forced pointer | - | keep mounted true',
		'trigger-approached/mousedown':
			'open "Banana" value=Banana [a b*@1/none c d] forced pointer | - | keep mounted true',
		'trigger-approached/disabled': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'item-hovered': 'open "Banana" value=Banana [a b c*@2/pointer d] pointer | - | report c@2 pointer',
		'item-hovered/still': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'item-hovered/off': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'items-left': 'open "Banana" value=Banana [a b c d] pointer | - | report none@-1 pointer',
		'items-left/touch': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'item-pressed':
			'open "Banana" value=Banana [a b*@1/none c d] pending=item-press(close) pointer | - | propose Cherry item-press by click, item-press-close click',
		'item-pressed/highlighted':
			'open "Banana" value=Banana [a b*@1/none c d] pending=item-press(close) pointer | - | propose Banana item-press by key, item-press-close key',
		'item-pressed/disabled-item': 'open "Banana" value=Banana [a b*@1/none c d] pointer | consumed | -',
		'item-pressed/read-only': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'item-link-pressed': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | item-press-close click',
		'item-link-pressed/page': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'item-link-pressed/skips-item-pressed':
			'open "Banana" value=Banana [a b*@1/none c d] pointer | - | item-press-close click',
		'list-enter-pressed':
			'open "Banana" value=Banana [a b*@1/none c d] pointer clicking=b/enter | consumed | press highlighted',
		'hidden-input-autofilled':
			'open "Banana" value=Banana [a b*@1/none c d] pending=none forced pointer | - | keep mounted true, propose Cherry none by input',
		'hidden-input-autofilled/in-collection':
			'open "Banana" value=Banana [a b*@1/none c d] pending=none pointer | - | propose Elderberry none by input',
		'hidden-input-focused': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | forward focus input-or-trigger',
		'clear-pressed':
			'open "" value=Banana [a b*@1/none c d] pending=clear-press pointer | - | report none@-1 pointer, input "" clear-press, propose null clear-press by click, focus input, report b@1 none, scroll b',
		'clear-pressed/disabled': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'chip-remove-pressed': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'chip-remove-pressed/missing': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'chip-remove-pressed/read-only': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'chip-remove-pressed/disabled': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'chip-remove-pressed/keyboard': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'chip-key-pressed': 'open "Banana" value=Banana [a b*@1/none c d] pointer | handled | focus chip 0',
		'chip-key-pressed/past-last': 'open "Banana" value=Banana [a b*@1/none c d] pointer | handled | focus input',
		'chip-key-pressed/remove': 'open "Banana" value=Banana [a b*@1/none c d] pointer | consumed | focus chip 1',
		'chip-key-pressed/open': 'open "Banana" value=Banana [a b*@1/none c d] pointer | consumed | focus input',
		'chip-key-pressed/character': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | focus input',
		'chip-key-pressed/read-only': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'list-rendered': 'open "Banana" value=Banana [a b*@1/none c d] list-rendered pointer | - | -',
		'list-removed': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'list-changes-rendered': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'list-changes-rendered/label-match': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'popup-opened': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'popup-opened/keyboard': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'popup-opened/given': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'popup-opened/given-left': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'popup-opened/auto': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'popup-opened/auto-pressed': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'open-granted': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'open-refused': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		'popup-closed': 'closing "Banana" value=Banana [a b*@1/none c d] untouched="" | - | -',
		'popup-hidden': 'open "Banana" value=Banana [a b*@1/none c d] pointer | - | -',
		destroyed: 'destroyed | - | -',
	},
};
