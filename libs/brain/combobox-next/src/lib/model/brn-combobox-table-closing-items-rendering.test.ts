import type { ColumnName } from './brn-combobox-table-columns.test';

export const CLOSING_ITEMS_RENDERING_ROWS: Record<'closing/items-rendering', Record<ColumnName, string>> = {
	'closing/items-rendering': {
		'item-added':
			'closing "Banana" value=Banana [a b*@1/none c d e] pending=none forced list-rendering untouched="" | - | propose Elderberry none by none',
		'item-added/first':
			'closing "Banana" value=Banana [e a b*@2/none c d] pending=none forced list-rendering untouched="" | - | report b@2 none, scroll b, propose Elderberry none by none',
		'item-changed':
			'closing "Banana" value=Banana [a b*@1/none c d] forced list-rendering autofill="elderberry" untouched="" | - | -',
		'item-changed/unknown': 'same | - | -',
		'item-removed':
			'closing "Banana" value=Banana [a c d] forced list-rendering autofill="elderberry" untouched="" | - | report none@-1 none',
		'item-removed/unknown': 'same | - | -',
		'matching-changed':
			'closing "Banana" value=Banana [a b*@1/none c d] forced list-rendering autofill="elderberry" untouched="" | - | -',
		'auto-highlight-changed':
			'closing "Banana" value=Banana [a b*@1/none c d] forced list-rendering autofill="elderberry" untouched="" | - | -',
		'auto-highlight-changed/when-filtered':
			'closing "Banana" value=Banana [a b*@1/none c d] forced list-rendering autofill="elderberry" untouched="" | - | -',
		'auto-highlight-changed/always':
			'closing "Banana" value=Banana [a b*@1/none c d] forced list-rendering autofill="elderberry" untouched="" | - | -',
		'labels-changed':
			'closing "Blueberry" value=Banana [a b*@1/none c d] forced list-rendering autofill="elderberry" untouched="" | - | input "Blueberry" none',
		'collection-changed':
			'closing "Banana" value=Banana [a b*@1/none c d] pending=none forced list-rendering untouched="" | - | propose Elderberry none by none',
		'value-changed':
			'closing "Cherry" value=Cherry [a b*@1/none c d] forced list-rendering untouched="" | - | input "Cherry" none',
		'value-changed/echo': 'closing "Banana" value=Banana [a b*@1/none c d] forced list-rendering untouched="" | - | -',
		'value-changed/given': 'closing "Banana" value=Cherry [a b*@1/none c d] forced list-rendering untouched="" | - | -',
		'value-changed/other-mode':
			'closing "Banana" value=Banana [a b*@1/none c d] forced list-rendering untouched="" | - | -',
		'value-changed/answer-to-clear':
			'closing "" value=null [a b*@1/none c d] forced list-rendering untouched="" | - | input "" none',
		'value-changed/answer-to-pick':
			'closing "Banana" value=Banana [a b*@1/none c d] forced list-rendering untouched="" | - | -',
		'value-changed/multiple':
			'closing "Banana" value=Banana [a b*@1/none c d] forced list-rendering untouched="" | - | -',
		'mode-changed':
			'closing "" value=[Banana] [a b*@1/none c d] user-query forced list-rendering autofill="elderberry" untouched="" | - | input "" none',
		'mode-changed/single':
			'closing "Cherry" value=Cherry [a b*@1/none c d] forced list-rendering autofill="elderberry" untouched="" | - | input "Cherry" none',
		'value-settled': 'same | - | -',
		'value-settled/refused': 'same | - | -',
		'input-value-changed':
			'closing "ch" value=Banana [a b*@1/none c d] user-query asks-highlight forced list-rendering autofill="elderberry" untouched="" | - | -',
		'input-value-changed/auto':
			'closing "ch" value=Banana [a b*@1/none c d] user-query asks-highlight forced list-rendering autofill="elderberry" untouched="" | - | -',
		'input-value-changed/cleared':
			'closing "" value=Banana [a b*@1/none c d] forced list-rendering autofill="elderberry" untouched="" | - | -',
		'input-value-seeded':
			'closing "an" value=Banana [a b*@1/none c d] forced list-rendering autofill="elderberry" untouched="" | - | -',
		'input-value-input-changed':
			'closing "Ch" value=Banana [a b*@1/none c d] forced list-rendering autofill="elderberry" untouched="" | - | -',
		'input-value-input-changed/same': 'same | - | -',
		'input-edited':
			'closing "ch" value=Banana [c] user-query asks-highlight forced list-rendering autofill="elderberry" released-changed | - | input "ch" input-change, reset scroll, report none@-1 none, open input-change',
		'input-edited/autofill':
			'closing "ch" value=Banana [a b*@1/none c d] forced list-rendering autofill="elderberry" untouched="" | - | input "ch" input-change',
		'input-edited/empty':
			'closing "" value=Banana [a b*@1/none c d] pending=input-clear forced list-rendering autofill="elderberry" untouched="" | - | input "" input-change, reset scroll, propose null input-clear by input',
		'input-edited/empty-no-click-open':
			'closing "" value=Banana [a b*@1/none c d] pending=input-clear forced list-rendering autofill="elderberry" untouched="" | - | input "" input-change, reset scroll, propose null input-clear by input',
		'input-edited/composing':
			'closing "Banana" value=Banana [a b*@1/none c d] asks-highlight forced list-rendering autofill="elderberry" untouched="" | - | open input-change',
		'input-edited/read-only': 'same | - | -',
		'composition-ended':
			'closing "ch" value=Banana [c] user-query asks-highlight forced list-rendering autofill="elderberry" released-changed | - | input "ch" input-change, reset scroll, report none@-1 none, open input-change',
		'key-pressed':
			'closing "Banana" value=Banana [a b*@1/none c d] forced list-rendering autofill="elderberry" untouched="" opening=first | handled | open list-navigation',
		'key-pressed/up':
			'closing "Banana" value=Banana [a b*@1/none c d] forced list-rendering autofill="elderberry" untouched="" opening=last | handled | open list-navigation',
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
			'closing "Banana" value=Banana [a b*@1/none c d] forced list-rendering autofill="elderberry" untouched="" opening=last | handled | open list-navigation',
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
			'closing "Banana" value=Banana [a b*@1/none c d] forced list-rendering autofill="elderberry" untouched="" opening=first | handled | open list-navigation',
		'key-pressed/toward-chips': 'same | - | -',
		'input-registered':
			'closing "" value=Banana [a b*@1/none c d] hidden-in-popup in-popup forced list-rendering autofill="elderberry" untouched="" | - | input "" none, rename triggers',
		'input-registered/given':
			'closing "Banana" value=Banana [a b*@1/none c d] seeded in-popup forced list-rendering autofill="elderberry" untouched="" | - | rename triggers',
		'input-registered/seeded':
			'closing "Banana" value=Banana [a b*@1/none c d] seeded in-popup forced list-rendering autofill="elderberry" untouched="" | - | rename triggers',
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
			'closing "Banana" value=Banana [a b*@1/none c d] forced list-rendering autofill="elderberry" untouched="" opening=first | consumed | focus input, open list-navigation',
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
			'closing "Banana" value=Banana [a b*@1/none c d] pending=none forced list-rendering untouched="" | - | propose Cherry none by input',
		'hidden-input-autofilled/in-collection':
			'closing "Banana" value=Banana [a b*@1/none c d] pending=none forced list-rendering untouched="" | - | propose Elderberry none by input',
		'hidden-input-focused': 'same | - | forward focus input-or-trigger',
		'clear-pressed':
			'closing "" value=Banana [a b*@1/none c d] pending=clear-press forced list-rendering autofill="elderberry" untouched="" | - | input "" clear-press, propose null clear-press by click, focus input',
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
			'closing "Banana" value=Banana [a b*@1/none c d] forced list-rendered autofill="elderberry" untouched="" | - | -',
		'list-removed': 'closing "Banana" value=Banana [a b*@1/none c d] forced autofill="elderberry" untouched="" | - | -',
		'list-changes-rendered':
			'closing "Banana" value=Banana [a b*@1/none c d] forced list-rendered autofill="elderberry" untouched="" | - | -',
		'list-changes-rendered/label-match':
			'closing "Banana" value=Banana [a b*@1/none c d] pending=none forced list-rendered untouched="" | - | propose Date none by none',
		'popup-opened':
			'open "Banana" value=Banana [a b*@1/none c d] forced list-rendering autofill="elderberry" pointer | - | -',
		'popup-opened/keyboard':
			'open "Banana" value=Banana [a b*@1/none c d] forced list-rendering autofill="elderberry" keyboard | - | -',
		'popup-opened/given':
			'open "Cherry" value=Banana [c] seeded forced list-rendering autofill="elderberry" pointer query-changed | - | report none@-1 none',
		'popup-opened/given-left':
			'open "an" value=Banana [b*@0/none] seeded forced list-rendering autofill="elderberry" pointer query-changed | - | report b@0 none, scroll b',
		'popup-opened/auto':
			'open "Banana" value=Banana [a b*@1/none c d] forced list-rendering autofill="elderberry" pointer | - | -',
		'popup-opened/auto-pressed':
			'open "Banana" value=Banana [a b*@1/none c d] forced list-rendering autofill="elderberry" pointer | - | -',
		'open-granted': 'same | - | -',
		'open-refused': 'same | - | -',
		'popup-closed': 'same | - | -',
		'popup-hidden':
			'closed "Banana" value=Banana [a b c d] forced list-rendering autofill="elderberry" | - | report none@-1 none',
		destroyed: 'destroyed | - | -',
	},
};
