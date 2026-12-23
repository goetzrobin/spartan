import type { ColumnName } from './brn-combobox-table-columns.test';

export const ITEMS_RENDERING_ROWS: Record<'closed/items-rendering', Record<ColumnName, string>> = {
	'closed/items-rendering': {
		'item-added':
			'closed "Banana" value=Banana [a b c d e] pending=none forced list-rendering | - | propose Elderberry none by none',
		'item-added/first':
			'closed "Banana" value=Banana [e a b c d] pending=none forced list-rendering | - | propose Elderberry none by none',
		'item-changed': 'closed "Banana" value=Banana [a b c d] forced list-rendering autofill="elderberry" | - | -',
		'item-changed/unknown': 'same | - | -',
		'item-removed': 'closed "Banana" value=Banana [a c d] forced list-rendering autofill="elderberry" | - | -',
		'item-removed/unknown': 'same | - | -',
		'matching-changed': 'same | - | -',
		'auto-highlight-changed': 'same | - | -',
		'auto-highlight-changed/when-filtered': 'same | - | -',
		'auto-highlight-changed/always': 'same | - | -',
		'labels-changed':
			'closed "Blueberry" value=Banana [b] forced list-rendering autofill="elderberry" | - | input "Blueberry" none',
		'collection-changed':
			'closed "Banana" value=Banana [a b c d] pending=none forced list-rendering | - | propose Elderberry none by none',
		'value-changed': 'closed "Cherry" value=Cherry [a b c d] forced list-rendering | - | input "Cherry" none',
		'value-changed/echo': 'closed "Banana" value=Banana [a b c d] forced list-rendering | - | -',
		'value-changed/given': 'closed "Banana" value=Cherry [b] forced list-rendering | - | -',
		'value-changed/other-mode': 'closed "Banana" value=Banana [a b c d] forced list-rendering | - | -',
		'value-changed/answer-to-clear': 'closed "" value=null [a b c d] forced list-rendering | - | input "" none',
		'value-changed/answer-to-pick': 'closed "Banana" value=Banana [a b c d] forced list-rendering | - | -',
		'value-changed/multiple': 'closed "Banana" value=Banana [a b c d] forced list-rendering | - | -',
		'mode-changed':
			'closed "" value=[Banana] [a b c d] user-query forced list-rendering autofill="elderberry" | - | input "" none',
		'mode-changed/single':
			'closed "Cherry" value=Cherry [a b c d] forced list-rendering autofill="elderberry" | - | input "Cherry" none',
		'value-settled': 'same | - | -',
		'value-settled/refused': 'same | - | -',
		'input-value-changed':
			'closed "ch" value=Banana [c] user-query asks-highlight forced list-rendering autofill="elderberry" | - | -',
		'input-value-changed/auto':
			'closed "ch" value=Banana [c] user-query asks-highlight forced list-rendering autofill="elderberry" | - | -',
		'input-value-changed/cleared':
			'closed "" value=Banana [a b c d] forced list-rendering autofill="elderberry" | - | -',
		'input-value-seeded': 'closed "an" value=Banana [b] forced list-rendering autofill="elderberry" | - | -',
		'input-value-input-changed': 'closed "Ch" value=Banana [c] forced list-rendering autofill="elderberry" | - | -',
		'input-value-input-changed/same': 'same | - | -',
		'input-edited':
			'closed "ch" value=Banana [c] user-query asks-highlight forced list-rendering autofill="elderberry" | - | input "ch" input-change, reset scroll, open input-change',
		'input-edited/autofill':
			'closed "ch" value=Banana [c] forced list-rendering autofill="elderberry" | - | input "ch" input-change',
		'input-edited/empty':
			'closed "" value=Banana [a b c d] pending=input-clear forced list-rendering autofill="elderberry" | - | input "" input-change, reset scroll, propose null input-clear by input',
		'input-edited/empty-no-click-open':
			'closed "" value=Banana [a b c d] pending=input-clear forced list-rendering autofill="elderberry" | - | input "" input-change, reset scroll, propose null input-clear by input',
		'input-edited/composing':
			'closed "Banana" value=Banana [a b c d] asks-highlight forced list-rendering autofill="elderberry" | - | open input-change',
		'input-edited/read-only': 'same | - | -',
		'composition-ended':
			'closed "ch" value=Banana [c] user-query asks-highlight forced list-rendering autofill="elderberry" | - | input "ch" input-change, reset scroll, open input-change',
		'key-pressed':
			'closed "Banana" value=Banana [a b c d] forced list-rendering autofill="elderberry" opening=first | handled | open list-navigation',
		'key-pressed/up':
			'closed "Banana" value=Banana [a b c d] forced list-rendering autofill="elderberry" opening=last | handled | open list-navigation',
		'key-pressed/enter': 'same | - | -',
		'key-pressed/space': 'same | - | -',
		'key-pressed/escape':
			'closed "" value=Banana [a b c d] pending=escape-key forced list-rendering autofill="elderberry" | stopped | input "" escape-key, propose null escape-key by key',
		'key-pressed/backspace': 'same | - | -',
		'key-pressed/backspace-first-chip': 'same | - | -',
		'key-pressed/backspace-stale-chips': 'same | - | -',
		'key-pressed/home': 'same | consumed | caret start',
		'key-pressed/end': 'same | consumed | caret end',
		'key-pressed/page-down': 'same | - | -',
		'key-pressed/skip-disabled':
			'closed "Banana" value=Banana [a b c d] forced list-rendering autofill="elderberry" opening=last | handled | open list-navigation',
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
			'closed "Banana" value=Banana [a b c d] forced list-rendering autofill="elderberry" opening=first | handled | open list-navigation',
		'key-pressed/toward-chips': 'same | - | -',
		'input-registered':
			'closed "" value=Banana [a b c d] hidden-in-popup in-popup forced list-rendering autofill="elderberry" | - | input "" none, rename triggers',
		'input-registered/given':
			'closed "Banana" value=Banana [a b c d] seeded in-popup forced list-rendering autofill="elderberry" | - | rename triggers',
		'input-registered/seeded':
			'closed "Banana" value=Banana [a b c d] seeded in-popup forced list-rendering autofill="elderberry" | - | rename triggers',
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
			'closed "Banana" value=Banana [a b c d] forced list-rendering autofill="elderberry" opening=first | consumed | focus input, open list-navigation',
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
			'closed "Banana" value=Banana [a b c d] pending=none forced list-rendering | - | propose Cherry none by input',
		'hidden-input-autofilled/in-collection':
			'closed "Banana" value=Banana [a b c d] pending=none forced list-rendering | - | propose Elderberry none by input',
		'hidden-input-focused': 'same | - | forward focus input-or-trigger',
		'clear-pressed':
			'closed "" value=Banana [a b c d] pending=clear-press forced list-rendering autofill="elderberry" | - | input "" clear-press, propose null clear-press by click, focus input',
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
		'list-rendered': 'closed "Banana" value=Banana [a b c d] forced list-rendered autofill="elderberry" | - | -',
		'list-removed': 'closed "Banana" value=Banana [a b c d] forced autofill="elderberry" | - | -',
		'list-changes-rendered':
			'closed "Banana" value=Banana [a b c d] forced list-rendered autofill="elderberry" | - | -',
		'list-changes-rendered/label-match':
			'closed "Banana" value=Banana [a b c d] pending=none forced list-rendered | - | propose Date none by none',
		'popup-opened':
			'open "Banana" value=Banana [a b*@1/none c d] forced list-rendering autofill="elderberry" pointer | - | report b@1 none, scroll b',
		'popup-opened/keyboard':
			'open "Banana" value=Banana [a b*@1/none c d] forced list-rendering autofill="elderberry" keyboard | - | report b@1 none, scroll b',
		'popup-opened/given':
			'open "Cherry" value=Banana [c] seeded forced list-rendering autofill="elderberry" pointer query-changed awaiting-items=none | - | -',
		'popup-opened/given-left':
			'open "an" value=Banana [b*@0/none] seeded forced list-rendering autofill="elderberry" pointer query-changed | - | report b@0 none, scroll b',
		'popup-opened/auto':
			'open "Banana" value=Banana [a b*@1/none c d] forced list-rendering autofill="elderberry" pointer | - | report b@1 none, scroll b',
		'popup-opened/auto-pressed':
			'open "Banana" value=Banana [a b*@1/none c d] forced list-rendering autofill="elderberry" pointer | - | report b@1 none, scroll b',
		'open-granted': 'same | - | -',
		'open-refused': 'same | - | -',
		'popup-closed': 'same | - | -',
		'popup-hidden': 'same | - | -',
		destroyed: 'destroyed | - | -',
	},
};
