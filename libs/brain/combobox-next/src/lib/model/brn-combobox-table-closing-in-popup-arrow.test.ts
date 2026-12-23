import type { ColumnName } from './brn-combobox-table-columns.test';

export const CLOSING_IN_POPUP_ARROW_ROWS: Record<'closing/in-popup-arrow', Record<ColumnName, string>> = {
	'closing/in-popup-arrow': {
		'item-added': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" opening=first | - | -',
		'item-added/first': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" opening=first | - | -',
		'item-changed': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" opening=first | - | -',
		'item-changed/unknown': 'same | - | -',
		'item-removed': 'closing "an" value=Banana [] user-query in-popup typed left="an"/"an" opening=first | - | -',
		'item-removed/unknown': 'same | - | -',
		'matching-changed': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" opening=first | - | -',
		'auto-highlight-changed':
			'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" opening=first | - | -',
		'auto-highlight-changed/when-filtered':
			'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" opening=first | - | -',
		'auto-highlight-changed/always':
			'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" opening=first | - | -',
		'labels-changed': 'closing "an" value=Banana [] user-query in-popup typed left="an"/"an" opening=first | - | -',
		'collection-changed': 'closing "an" value=Banana [] user-query in-popup typed left="an"/"an" opening=first | - | -',
		'value-changed': 'closing "an" value=Cherry [b] user-query in-popup typed left="an"/"an" | - | -',
		'value-changed/echo': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | -',
		'value-changed/given': 'closing "an" value=Cherry [b] user-query in-popup typed left="an"/"an" | - | -',
		'value-changed/other-mode': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | -',
		'value-changed/answer-to-clear': 'closing "an" value=null [b] user-query in-popup typed left="an"/"an" | - | -',
		'value-changed/answer-to-pick': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | -',
		'value-changed/multiple': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | -',
		'mode-changed': 'closing "" value=[Banana] [b] hidden-in-popup in-popup left="an"/"an" | - | input "" none',
		'mode-changed/single': 'closing "an" value=Cherry [b] hidden-in-popup in-popup typed left="an"/"an" | - | -',
		'value-settled': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | -',
		'value-settled/refused': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | -',
		'input-value-changed': 'closing "ch" value=Banana [b] user-query in-popup typed left="an"/"an" | - | -',
		'input-value-changed/auto':
			'closing "ch" value=Banana [b] user-query in-popup asks-highlight left="an"/"an" | - | -',
		'input-value-changed/cleared': 'closing "" value=Banana [b] hidden-in-popup in-popup left="an"/"an" | - | -',
		'input-value-seeded': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | -',
		'input-value-input-changed': 'closing "Ch" value=Banana [b] hidden-in-popup in-popup typed left="an"/"an" | - | -',
		'input-value-input-changed/same':
			'closing "Banana" value=Banana [b] hidden-in-popup in-popup typed left="an"/"an" | - | -',
		'input-edited':
			'closing "ch" value=Banana [b] user-query in-popup typed asking(left="an"/"an") | - | input "ch" input-change, reset scroll, open input-change',
		'input-edited/autofill':
			'closing "ch" value=Banana [b] user-query in-popup typed left="an"/"an" | - | input "ch" input-change',
		'input-edited/empty':
			'closing "" value=Banana [b] user-query in-popup left="an"/"an" | - | input "" input-change, reset scroll',
		'input-edited/empty-no-click-open':
			'closing "" value=Banana [b] user-query in-popup left="an"/"an" | - | input "" input-change, reset scroll',
		'input-edited/composing':
			'closing "an" value=Banana [b] user-query in-popup typed asking(left="an"/"an") | - | open input-change',
		'input-edited/read-only': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | -',
		'composition-ended':
			'closing "ch" value=Banana [b] user-query in-popup typed asking(left="an"/"an") | - | input "ch" input-change, reset scroll, open input-change',
		'key-pressed':
			'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" opening=first | handled | open list-navigation',
		'key-pressed/up':
			'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" opening=last | handled | open list-navigation',
		'key-pressed/enter': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | -',
		'key-pressed/space': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | -',
		'key-pressed/escape': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | -',
		'key-pressed/backspace': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | -',
		'key-pressed/backspace-first-chip':
			'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | -',
		'key-pressed/backspace-stale-chips':
			'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | -',
		'key-pressed/home':
			'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | consumed | caret start',
		'key-pressed/end': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | consumed | caret end',
		'key-pressed/page-down': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | -',
		'key-pressed/skip-disabled':
			'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" opening=last | handled | open list-navigation',
		'key-pressed/jump-home':
			'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | consumed | caret start',
		'key-pressed/jump-end':
			'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | consumed | caret end',
		'key-pressed/jump-page-up': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | -',
		'key-pressed/jump-page-down': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | -',
		'key-pressed/page-up': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | -',
		'key-pressed/jump-shift-end': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | -',
		'key-pressed/jump-composing': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | -',
		'key-pressed/jump-disabled': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | -',
		'key-pressed/jump-read-only': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | -',
		'key-pressed/character': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | -',
		'key-pressed/shift-arrow': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | -',
		'key-pressed/composing': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | -',
		'key-pressed/read-only-enter': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | -',
		'key-pressed/read-only-arrow':
			'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" opening=first | handled | open list-navigation',
		'key-pressed/toward-chips': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | -',
		'input-registered':
			'closing "" value=Banana [b] hidden-in-popup in-popup left="an"/"an" opening=first | - | input "" none',
		'input-registered/given': 'same | - | -',
		'input-registered/seeded': 'same | - | -',
		'input-registered/beside':
			'closing "Banana" value=Banana [b] typed left="an"/"an" opening=first | - | input "Banana" none, rename triggers',
		'input-pressed': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | open input-press',
		'input-pressed/no-click-open': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | -',
		'input-pressed/disabled': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | -',
		'trigger-pressed': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | focus input',
		'trigger-pressed/read-only': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | -',
		'input-area-pressed':
			'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | handled | focus input, open input-press',
		'input-area-pressed/no-click-open':
			'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | handled | focus input',
		'input-area-pressed/disabled':
			'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | handled | -',
		'trigger-key-pressed':
			'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" opening=first | consumed | focus input, open list-navigation',
		'trigger-key-pressed/other': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | -',
		'trigger-key-pressed/disabled': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | -',
		'trigger-key-pressed/trigger-disabled':
			'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | -',
		'trigger-approached':
			'closing "an" value=Banana [b] user-query in-popup typed forced left="an"/"an" | - | keep mounted true',
		'trigger-approached/mousedown':
			'closing "an" value=Banana [b] user-query in-popup typed forced left="an"/"an" | - | keep mounted true',
		'trigger-approached/disabled': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | -',
		'item-hovered': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | -',
		'item-hovered/still': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | -',
		'item-hovered/off': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | -',
		'items-left': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | -',
		'items-left/touch': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | -',
		'item-pressed': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | -',
		'item-pressed/highlighted': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | -',
		'item-pressed/disabled-item':
			'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | consumed | -',
		'item-pressed/read-only': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | -',
		'item-link-pressed': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | -',
		'item-link-pressed/page': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | -',
		'item-link-pressed/skips-item-pressed':
			'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | -',
		'list-enter-pressed': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | -',
		'hidden-input-autofilled':
			'closing "an" value=Banana [b] pending=none user-query in-popup typed forced left="an"/"an" | - | keep mounted true, propose Cherry none by input',
		'hidden-input-autofilled/in-collection':
			'closing "an" value=Banana [b] pending=none user-query in-popup typed left="an"/"an" | - | propose Elderberry none by input',
		'hidden-input-focused':
			'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | forward focus trigger',
		'clear-pressed':
			'closing "" value=Banana [b] pending=clear-press hidden-in-popup in-popup left="an"/"an" | - | input "" clear-press, propose null clear-press by click, focus input',
		'clear-pressed/disabled': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | -',
		'chip-remove-pressed': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | -',
		'chip-remove-pressed/missing': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | -',
		'chip-remove-pressed/read-only': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | -',
		'chip-remove-pressed/disabled': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | -',
		'chip-remove-pressed/keyboard': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | -',
		'chip-key-pressed':
			'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | handled | focus chip 0',
		'chip-key-pressed/past-last':
			'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | handled | focus input',
		'chip-key-pressed/remove':
			'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | consumed | focus chip 1',
		'chip-key-pressed/open':
			'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | consumed | focus input, open list-navigation',
		'chip-key-pressed/character':
			'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | focus input',
		'chip-key-pressed/read-only': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | -',
		'list-rendered':
			'closing "an" value=Banana [b] user-query in-popup typed list-rendered left="an"/"an" opening=first | - | -',
		'list-removed': 'same | - | -',
		'list-changes-rendered': 'same | - | -',
		'list-changes-rendered/label-match': 'same | - | -',
		'popup-opened':
			'open "" value=Banana [a b*@1/none c d] hidden-in-popup in-popup pointer | - | input "" input-clear, report b@1 none, scroll b',
		'popup-opened/keyboard':
			'open "" value=Banana [a b*@1/none c d] hidden-in-popup in-popup keyboard | - | input "" input-clear, report b@1 none, scroll b',
		'popup-opened/given': 'open "Cherry" value=Banana [c] seeded in-popup typed pointer query-changed | - | -',
		'popup-opened/given-left':
			'open "an" value=Banana [b] user-query in-popup typed pointer awaiting-clear=first | - | input "" input-clear',
		'popup-opened/auto':
			'open "" value=Banana [a b*@1/none c d] hidden-in-popup in-popup pointer | - | input "" input-clear, report b@1 none, scroll b',
		'popup-opened/auto-pressed':
			'open "" value=Banana [a b*@1/none c d] hidden-in-popup in-popup pointer | - | input "" input-clear, report b@1 none, scroll b',
		'open-granted': 'same | - | -',
		'open-refused': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | -',
		'popup-closed': 'closing "an" value=Banana [b] user-query in-popup typed left="an"/"an" | - | -',
		'popup-hidden': 'closed "" value=Banana [a b c d] hidden-in-popup in-popup | - | input "" input-clear',
		destroyed: 'destroyed | - | -',
	},
};
