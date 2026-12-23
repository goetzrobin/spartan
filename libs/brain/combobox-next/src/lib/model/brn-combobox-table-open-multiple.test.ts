import type { ColumnName } from './brn-combobox-table-columns.test';

export const OPEN_MULTIPLE_ROWS: Record<'open/multiple', Record<ColumnName, string>> = {
	'open/multiple': {
		'item-added': 'open "" value=[Banana Cherry] [a b*@1/none c d e] user-query pointer | - | -',
		'item-added/first':
			'open "" value=[Banana Cherry] [e a b*@2/none c d] user-query pointer | - | report b@2 none, scroll b',
		'item-changed': 'open "" value=[Banana Cherry] [a b*@1/none c d] user-query pointer | - | -',
		'item-changed/unknown': 'same | - | -',
		'item-removed': 'open "" value=[Banana Cherry] [a c d] user-query pointer | - | report none@-1 none',
		'item-removed/unknown': 'same | - | -',
		'matching-changed': 'open "" value=[Banana Cherry] [a b*@1/none c d] user-query pointer | - | -',
		'auto-highlight-changed': 'open "" value=[Banana Cherry] [a b*@1/none c d] user-query pointer | - | -',
		'auto-highlight-changed/when-filtered':
			'open "" value=[Banana Cherry] [a b*@1/none c d] user-query pointer | - | -',
		'auto-highlight-changed/always': 'open "" value=[Banana Cherry] [a b*@1/none c d] user-query pointer | - | -',
		'labels-changed': 'open "" value=[Banana Cherry] [a b*@1/none c d] user-query pointer | - | -',
		'collection-changed': 'open "" value=[Banana Cherry] [a b*@1/none c d] user-query pointer | - | -',
		'value-changed': 'same | - | -',
		'value-changed/echo': 'same | - | -',
		'value-changed/given': 'same | - | -',
		'value-changed/other-mode': 'open "" value=[Cherry] [a b c d] user-query pointer | - | report none@-1 none',
		'value-changed/answer-to-clear': 'same | - | -',
		'value-changed/answer-to-pick':
			'open "" value=[Banana Cherry Apple] [a b c d] user-query pointer | - | report none@-1 none',
		'value-changed/multiple':
			'open "" value=[Apple Banana Cherry] [a b c d] user-query pointer | - | report none@-1 none',
		'mode-changed': 'open "" value=[Banana] [a b*@1/none c d] user-query pointer | - | -',
		'mode-changed/single': 'open "Cherry" value=Cherry [a b*@1/none c d] pointer | - | input "Cherry" none',
		'value-settled': 'same | - | -',
		'value-settled/refused': 'same | - | -',
		'input-value-changed':
			'open "ch" value=[Banana Cherry] [c] user-query asks-highlight pointer query-changed | - | report none@-1 none',
		'input-value-changed/auto':
			'open "ch" value=[Banana Cherry] [c*@0/none] user-query asks-highlight pointer query-changed | - | report c@0 none, scroll c',
		'input-value-changed/cleared': 'open "" value=[Banana Cherry] [a b*@1/none c d] user-query pointer | - | -',
		'input-value-seeded':
			'open "an" value=[Banana Cherry] [b*@0/none] user-query pointer | - | report b@0 none, scroll b',
		'input-value-input-changed':
			'open "Ch" value=[Banana Cherry] [c] user-query pointer query-changed | - | report none@-1 none',
		'input-value-input-changed/same':
			'open "Banana" value=[Banana Cherry] [b*@0/none] user-query pointer query-changed | - | report b@0 none, scroll b',
		'input-edited':
			'open "ch" value=[Banana Cherry] [c] user-query asks-highlight pointer query-changed | - | input "ch" input-change, reset scroll, report none@-1 none',
		'input-edited/autofill':
			'open "ch" value=[Banana Cherry] [c] user-query pointer query-changed | - | input "ch" input-change, report none@-1 none',
		'input-edited/empty':
			'open "" value=[Banana Cherry] [a b*@1/none c d] user-query pointer | - | input "" input-change, reset scroll',
		'input-edited/empty-no-click-open':
			'open "" value=[Banana Cherry] [a b*@1/none c d] user-query pointer | - | input "" input-change, reset scroll, close input-clear',
		'input-edited/composing':
			'open "" value=[Banana Cherry] [a b c d] user-query asks-highlight pointer | - | report none@-1 none',
		'input-edited/read-only': 'same | - | -',
		'composition-ended':
			'open "ch" value=[Banana Cherry] [c] user-query asks-highlight pointer query-changed | - | input "ch" input-change, reset scroll, report none@-1 none',
		'key-pressed':
			'open "" value=[Banana Cherry] [a b c*@2/keyboard d] user-query keyboard | handled | report c@2 keyboard, scroll c',
		'key-pressed/up':
			'open "" value=[Banana Cherry] [a*@0/keyboard b c d] user-query keyboard | handled | report a@0 keyboard, scroll a',
		'key-pressed/enter':
			'open "" value=[Banana Cherry] [a b*@1/none c d] user-query pointer clicking=b/key | consumed | press highlighted',
		'key-pressed/space':
			'open "" value=[Banana Cherry] [a b*@1/none c d] user-query pointer clicking=b/key | consumed | press highlighted',
		'key-pressed/escape': 'same | - | -',
		'key-pressed/backspace':
			'open "" value=[Banana Cherry] [a b c d] pending=none user-query pointer | - | report none@-1 keyboard, propose [Banana] none by key',
		'key-pressed/backspace-first-chip':
			'open "" value=[Banana Cherry] [a b c d] pending=none user-query pointer | - | report none@-1 keyboard, propose [Cherry] none by key',
		'key-pressed/backspace-stale-chips': 'same | - | -',
		'key-pressed/home': 'same | consumed | caret start',
		'key-pressed/end': 'same | consumed | caret end',
		'key-pressed/page-down': 'same | - | -',
		'key-pressed/skip-disabled':
			'open "" value=[Banana Cherry] [a*@0/keyboard b c d] user-query keyboard | handled | report a@0 keyboard, scroll a',
		'key-pressed/jump-home':
			'open "" value=[Banana Cherry] [a*@0/keyboard b c d] user-query keyboard | handled | report a@0 keyboard, scroll a',
		'key-pressed/jump-end':
			'open "" value=[Banana Cherry] [a b c*@2/keyboard d] user-query keyboard | handled | report c@2 keyboard, scroll c',
		'key-pressed/jump-page-up':
			'open "" value=[Banana Cherry] [a*@0/keyboard b c d] user-query keyboard | handled | report a@0 keyboard, scroll a',
		'key-pressed/jump-page-down':
			'open "" value=[Banana Cherry] [a b c d*@3/keyboard] user-query keyboard | handled | report d@3 keyboard, scroll d',
		'key-pressed/page-up': 'same | - | -',
		'key-pressed/jump-shift-end': 'same | - | -',
		'key-pressed/jump-composing': 'same | - | -',
		'key-pressed/jump-disabled': 'same | - | -',
		'key-pressed/jump-read-only':
			'open "" value=[Banana Cherry] [a b c d*@3/keyboard] user-query keyboard | handled | report d@3 keyboard, scroll d',
		'key-pressed/character': 'same | - | -',
		'key-pressed/shift-arrow': 'same | - | -',
		'key-pressed/composing': 'same | - | -',
		'key-pressed/read-only-enter': 'same | consumed | -',
		'key-pressed/read-only-arrow':
			'open "" value=[Banana Cherry] [a b c*@2/keyboard d] user-query keyboard | handled | report c@2 keyboard, scroll c',
		'key-pressed/toward-chips': 'same | handled | focus chip 1',
		'input-registered':
			'open "" value=[Banana Cherry] [a b*@1/none c d] hidden-in-popup in-popup pointer | - | rename triggers',
		'input-registered/given':
			'open "" value=[Banana Cherry] [a b*@1/none c d] user-query in-popup pointer | - | rename triggers',
		'input-registered/seeded':
			'open "" value=[Banana Cherry] [a b*@1/none c d] user-query in-popup pointer | - | rename triggers',
		'input-registered/beside': 'same | - | -',
		'input-pressed': 'open "" value=[Banana Cherry] [a b*@1/none c d] user-query pointer | - | -',
		'input-pressed/no-click-open': 'open "" value=[Banana Cherry] [a b*@1/none c d] user-query pointer | - | -',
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
			'open "" value=[Banana Cherry] [a b*@1/none c d] user-query forced pointer | - | keep mounted true',
		'trigger-approached/mousedown':
			'open "" value=[Banana Cherry] [a b*@1/none c d] user-query forced pointer | - | keep mounted true',
		'trigger-approached/disabled': 'same | - | -',
		'item-hovered': 'open "" value=[Banana Cherry] [a b c*@2/pointer d] user-query pointer | - | report c@2 pointer',
		'item-hovered/still': 'same | - | -',
		'item-hovered/off': 'open "" value=[Banana Cherry] [a b*@1/none c d] user-query pointer | - | -',
		'items-left': 'open "" value=[Banana Cherry] [a b c d] user-query pointer | - | report none@-1 pointer',
		'items-left/touch': 'same | - | -',
		'item-pressed':
			'open "" value=[Banana Cherry] [a b*@1/none c d] pending=item-press(keep) user-query pointer | - | propose [Banana] item-press by click',
		'item-pressed/highlighted':
			'open "" value=[Banana Cherry] [a b*@1/none c d] pending=item-press(keep) user-query pointer | - | propose [Cherry] item-press by click',
		'item-pressed/disabled-item': 'same | consumed | -',
		'item-pressed/read-only': 'same | - | -',
		'item-link-pressed': 'same | - | item-press-close click',
		'item-link-pressed/page': 'same | - | -',
		'item-link-pressed/skips-item-pressed': 'same | - | item-press-close click',
		'list-enter-pressed':
			'open "" value=[Banana Cherry] [a b*@1/none c d] user-query pointer clicking=b/enter | consumed | press highlighted',
		'hidden-input-autofilled': 'same | - | -',
		'hidden-input-autofilled/in-collection': 'same | - | -',
		'hidden-input-focused': 'same | - | forward focus input-or-trigger',
		'clear-pressed':
			'open "" value=[Banana Cherry] [a b*@1/none c d] pending=clear-press user-query pointer | - | report none@-1 pointer, input "" clear-press, propose [] clear-press by click, focus input, report b@1 none, scroll b',
		'clear-pressed/disabled': 'same | - | -',
		'chip-remove-pressed':
			'open "" value=[Banana Cherry] [a b c d] pending=chip-remove-press user-query pointer | stopped | report none@-1 pointer, propose [Cherry] chip-remove-press by click, focus input',
		'chip-remove-pressed/missing': 'same | - | -',
		'chip-remove-pressed/read-only': 'same | - | -',
		'chip-remove-pressed/disabled': 'same | - | -',
		'chip-remove-pressed/keyboard':
			'open "" value=[Banana Cherry] [a b c d] pending=chip-remove-press user-query pointer | consumed | report none@-1 keyboard, propose [Cherry] chip-remove-press by key, focus input',
		'chip-key-pressed': 'same | handled | focus chip 0',
		'chip-key-pressed/past-last': 'same | handled | focus input',
		'chip-key-pressed/remove':
			'open "" value=[Banana Cherry] [a b c d] pending=none user-query pointer | consumed | report none@-1 keyboard, propose [Cherry] none by key, focus chip 1',
		'chip-key-pressed/open': 'same | consumed | focus input',
		'chip-key-pressed/character': 'same | - | focus input',
		'chip-key-pressed/read-only': 'same | - | -',
		'list-rendered': 'open "" value=[Banana Cherry] [a b*@1/none c d] user-query list-rendered pointer | - | -',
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
		'popup-closed': 'closing "" value=[Banana Cherry] [a b*@1/none c d] user-query untouched="" | - | -',
		'popup-hidden': 'same | - | -',
		destroyed: 'destroyed | - | -',
	},
};
