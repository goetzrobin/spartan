import type { ColumnName } from './brn-combobox-table-columns.test';

export const LISTED_CLOSING_ROWS: Record<
	'closing/list-rendered' | 'closing/items-rendering',
	Record<ColumnName, string>
> = {
	'closing/list-rendered': {
		'item-added':
			'closing "Banana" value=Banana [a b*@1/none c d e] list-rendering close-query="" | - | await list render',
		'item-added/first':
			'closing "Banana" value=Banana [e a b*@2/none c d] list-rendering close-query="" | - | report b@2 none, scroll b, await list render',
		'item-changed':
			'closing "Banana" value=Banana [a b*@1/none c d] list-rendering close-query="" | - | await list render',
		'item-changed/unknown': 'same | - | -',
		'item-removed': 'closing "Banana" value=Banana [a c d] list-rendered close-query="" | - | report none@-1 none',
		'item-removed/unknown': 'same | - | -',
		'matching-changed': 'closing "Banana" value=Banana [a b*@1/none c d] list-rendered close-query="" | - | -',
		'labels-changed':
			'closing "Blueberry" value=Banana [a b*@1/none c d] list-rendering close-query="" | - | input "Blueberry" none, await list render',
		'collection-changed':
			'closing "Banana" value=Banana [a b*@1/none c d] list-rendering close-query="" | - | await list render',
		'value-changed':
			'closing "Cherry" value=Cherry [a b*@1/none c d] list-rendered close-query="" | - | input "Cherry" none',
		'value-changed/echo': 'same | - | -',
		'value-changed/given': 'closing "Banana" value=Cherry [a b*@1/none c d] list-rendered close-query="" | - | -',
		'value-changed/other-mode': 'same | - | -',
		'value-changed/answer-to-clear':
			'closing "" value=null [a b*@1/none c d] list-rendered close-query="" | - | input "" none',
		'value-changed/answer-to-pick': 'same | - | -',
		'value-changed/multiple': 'same | - | -',
		'mode-changed':
			'closing "" value=[Banana] [a b*@1/none c d] user-query list-rendered close-query="" | - | input "" none',
		'mode-changed/single':
			'closing "Cherry" value=Cherry [a b*@1/none c d] list-rendered close-query="" | - | input "Cherry" none',
		'value-settled': 'same | - | -',
		'value-settled/refused': 'same | - | -',
		'input-value-changed':
			'closing "ch" value=Banana [a b*@1/none c d] user-query list-rendered close-query="" | - | -',
		'input-value-changed/auto':
			'closing "ch" value=Banana [a b*@1/none c d] user-query list-rendered close-query="" | - | -',
		'input-value-changed/cleared': 'closing "" value=Banana [a b*@1/none c d] list-rendered close-query="" | - | -',
		'input-value-input-changed': 'closing "Ch" value=Banana [a b*@1/none c d] list-rendered close-query="" | - | -',
		'input-value-input-changed/same': 'same | - | -',
		'input-edited':
			'closing "ch" value=Banana [a b*@1/none c d] user-query list-rendered close-query="" typed-while-closing | - | input "ch" input-change, open input-change',
		'input-edited/autofill':
			'closing "ch" value=Banana [a b*@1/none c d] list-rendered close-query="" | - | input "ch" input-change',
		'input-edited/empty':
			'closing "" value=Banana [a b*@1/none c d] pending=input-clear list-rendered close-query="" typed-while-closing | - | input "" input-change, propose null input-clear by input',
		'input-edited/empty-no-click-open':
			'closing "" value=Banana [a b*@1/none c d] pending=input-clear list-rendered close-query="" typed-while-closing | - | input "" input-change, propose null input-clear by input',
		'input-edited/composing':
			'closing "Banana" value=Banana [a b*@1/none c d] list-rendered close-query="" typed-while-closing | - | open input-change',
		'input-edited/read-only': 'same | - | -',
		'composition-ended':
			'closing "ch" value=Banana [a b*@1/none c d] user-query list-rendered close-query="" typed-while-closing | - | input "ch" input-change, open input-change',
		'key-pressed':
			'closing "Banana" value=Banana [a b*@1/none c d] list-rendered close-query="" opening=first | handled | open list-navigation',
		'key-pressed/up':
			'closing "Banana" value=Banana [a b*@1/none c d] list-rendered close-query="" opening=last | handled | open list-navigation',
		'key-pressed/enter': 'same | - | -',
		'key-pressed/space': 'same | - | -',
		'key-pressed/escape': 'same | - | -',
		'key-pressed/backspace': 'same | - | -',
		'key-pressed/backspace-first-chip': 'same | - | -',
		'key-pressed/backspace-stale-chips': 'same | - | -',
		'key-pressed/home': 'same | consumed | caret start',
		'key-pressed/end': 'same | consumed | caret end',
		'key-pressed/character': 'same | - | -',
		'key-pressed/shift-arrow': 'same | - | -',
		'key-pressed/composing': 'same | - | -',
		'key-pressed/read-only-enter': 'same | - | -',
		'key-pressed/read-only-arrow':
			'closing "Banana" value=Banana [a b*@1/none c d] list-rendered close-query="" opening=first | handled | open list-navigation',
		'key-pressed/toward-chips': 'same | - | -',
		'input-registered':
			'closing "" value=Banana [a b*@1/none c d] hidden-in-popup in-popup list-rendered close-query="" | - | input "" none, rename triggers',
		'input-registered/given':
			'closing "Banana" value=Banana [a b*@1/none c d] seeded in-popup list-rendered close-query="" | - | rename triggers',
		'input-registered/seeded':
			'closing "Banana" value=Banana [a b*@1/none c d] seeded in-popup list-rendered close-query="" | - | rename triggers',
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
			'closing "Banana" value=Banana [a b*@1/none c d] list-rendered close-query="" opening=first | consumed | focus input, open list-navigation',
		'trigger-key-pressed/other': 'same | - | -',
		'trigger-key-pressed/disabled': 'same | - | -',
		'trigger-key-pressed/trigger-disabled': 'same | - | -',
		'trigger-approached':
			'closing "Banana" value=Banana [a b*@1/none c d] forced list-rendered close-query="" | - | keep mounted true',
		'trigger-approached/mousedown':
			'closing "Banana" value=Banana [a b*@1/none c d] forced list-rendered close-query="" | - | keep mounted true',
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
			'closing "Banana" value=Banana [a b*@1/none c d] pending=none forced list-rendered close-query="" | - | keep mounted true, propose Cherry none by input',
		'hidden-input-autofilled/in-collection':
			'closing "Banana" value=Banana [a b*@1/none c d] pending=none list-rendered close-query="" | - | propose Elderberry none by input',
		'hidden-input-focused': 'same | - | forward focus input-or-trigger',
		'clear-pressed':
			'closing "" value=Banana [a b*@1/none c d] pending=clear-press list-rendered close-query="" | - | input "" clear-press, propose null clear-press by click, focus input',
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
		'list-rendered': 'same | - | -',
		'list-removed': 'closing "Banana" value=Banana [a b*@1/none c d] close-query="" | - | -',
		'list-changes-rendered': 'same | - | -',
		'list-changes-rendered/label-match': 'same | - | -',
		'popup-opened': 'open "Banana" value=Banana [a b*@1/none c d] list-rendered pointer | - | -',
		'popup-opened/keyboard': 'open "Banana" value=Banana [a b*@1/none c d] list-rendered keyboard | - | -',
		'popup-opened/given':
			'open "Cherry" value=Banana [c] seeded list-rendered pointer query-changed | - | report none@-1 none',
		'popup-closed': 'same | - | -',
		'popup-hidden': 'closed "Banana" value=Banana [a b c d] list-rendered | - | report none@-1 none',
		destroyed: 'destroyed | - | -',
	},
	'closing/items-rendering': {
		'item-added':
			'closing "Banana" value=Banana [a b*@1/none c d e] pending=none forced list-rendering close-query="" | - | propose Elderberry none by none',
		'item-added/first':
			'closing "Banana" value=Banana [e a b*@2/none c d] pending=none forced list-rendering close-query="" | - | report b@2 none, scroll b, propose Elderberry none by none',
		'item-changed':
			'closing "Banana" value=Banana [a b*@1/none c d] forced list-rendering autofill="elderberry" close-query="" | - | -',
		'item-changed/unknown': 'same | - | -',
		'item-removed':
			'closing "Banana" value=Banana [a c d] forced list-rendering autofill="elderberry" close-query="" | - | report none@-1 none',
		'item-removed/unknown': 'same | - | -',
		'matching-changed':
			'closing "Banana" value=Banana [a b*@1/none c d] forced list-rendering autofill="elderberry" close-query="" | - | -',
		'labels-changed':
			'closing "Blueberry" value=Banana [a b*@1/none c d] forced list-rendering autofill="elderberry" close-query="" | - | input "Blueberry" none',
		'collection-changed':
			'closing "Banana" value=Banana [a b*@1/none c d] pending=none forced list-rendering close-query="" | - | propose Elderberry none by none',
		'value-changed':
			'closing "Cherry" value=Cherry [a b*@1/none c d] forced list-rendering close-query="" | - | input "Cherry" none',
		'value-changed/echo':
			'closing "Banana" value=Banana [a b*@1/none c d] forced list-rendering close-query="" | - | -',
		'value-changed/given':
			'closing "Banana" value=Cherry [a b*@1/none c d] forced list-rendering close-query="" | - | -',
		'value-changed/other-mode':
			'closing "Banana" value=Banana [a b*@1/none c d] forced list-rendering close-query="" | - | -',
		'value-changed/answer-to-clear':
			'closing "" value=null [a b*@1/none c d] forced list-rendering close-query="" | - | input "" none',
		'value-changed/answer-to-pick':
			'closing "Banana" value=Banana [a b*@1/none c d] forced list-rendering close-query="" | - | -',
		'value-changed/multiple':
			'closing "Banana" value=Banana [a b*@1/none c d] forced list-rendering close-query="" | - | -',
		'mode-changed':
			'closing "" value=[Banana] [a b*@1/none c d] user-query forced list-rendering autofill="elderberry" close-query="" | - | input "" none',
		'mode-changed/single':
			'closing "Cherry" value=Cherry [a b*@1/none c d] forced list-rendering autofill="elderberry" close-query="" | - | input "Cherry" none',
		'value-settled': 'same | - | -',
		'value-settled/refused': 'same | - | -',
		'input-value-changed':
			'closing "ch" value=Banana [a b*@1/none c d] user-query forced list-rendering autofill="elderberry" close-query="" | - | -',
		'input-value-changed/auto':
			'closing "ch" value=Banana [a b*@1/none c d] user-query forced list-rendering autofill="elderberry" close-query="" | - | -',
		'input-value-changed/cleared':
			'closing "" value=Banana [a b*@1/none c d] forced list-rendering autofill="elderberry" close-query="" | - | -',
		'input-value-input-changed':
			'closing "Ch" value=Banana [a b*@1/none c d] forced list-rendering autofill="elderberry" close-query="" | - | -',
		'input-value-input-changed/same': 'same | - | -',
		'input-edited':
			'closing "ch" value=Banana [a b*@1/none c d] user-query forced list-rendering autofill="elderberry" close-query="" typed-while-closing | - | input "ch" input-change, open input-change',
		'input-edited/autofill':
			'closing "ch" value=Banana [a b*@1/none c d] forced list-rendering autofill="elderberry" close-query="" | - | input "ch" input-change',
		'input-edited/empty':
			'closing "" value=Banana [a b*@1/none c d] pending=input-clear forced list-rendering autofill="elderberry" close-query="" typed-while-closing | - | input "" input-change, propose null input-clear by input',
		'input-edited/empty-no-click-open':
			'closing "" value=Banana [a b*@1/none c d] pending=input-clear forced list-rendering autofill="elderberry" close-query="" typed-while-closing | - | input "" input-change, propose null input-clear by input',
		'input-edited/composing':
			'closing "Banana" value=Banana [a b*@1/none c d] forced list-rendering autofill="elderberry" close-query="" typed-while-closing | - | open input-change',
		'input-edited/read-only': 'same | - | -',
		'composition-ended':
			'closing "ch" value=Banana [a b*@1/none c d] user-query forced list-rendering autofill="elderberry" close-query="" typed-while-closing | - | input "ch" input-change, open input-change',
		'key-pressed':
			'closing "Banana" value=Banana [a b*@1/none c d] forced list-rendering autofill="elderberry" close-query="" opening=first | handled | open list-navigation',
		'key-pressed/up':
			'closing "Banana" value=Banana [a b*@1/none c d] forced list-rendering autofill="elderberry" close-query="" opening=last | handled | open list-navigation',
		'key-pressed/enter': 'same | - | -',
		'key-pressed/space': 'same | - | -',
		'key-pressed/escape': 'same | - | -',
		'key-pressed/backspace': 'same | - | -',
		'key-pressed/backspace-first-chip': 'same | - | -',
		'key-pressed/backspace-stale-chips': 'same | - | -',
		'key-pressed/home': 'same | consumed | caret start',
		'key-pressed/end': 'same | consumed | caret end',
		'key-pressed/character': 'same | - | -',
		'key-pressed/shift-arrow': 'same | - | -',
		'key-pressed/composing': 'same | - | -',
		'key-pressed/read-only-enter': 'same | - | -',
		'key-pressed/read-only-arrow':
			'closing "Banana" value=Banana [a b*@1/none c d] forced list-rendering autofill="elderberry" close-query="" opening=first | handled | open list-navigation',
		'key-pressed/toward-chips': 'same | - | -',
		'input-registered':
			'closing "" value=Banana [a b*@1/none c d] hidden-in-popup in-popup forced list-rendering autofill="elderberry" close-query="" | - | input "" none, rename triggers',
		'input-registered/given':
			'closing "Banana" value=Banana [a b*@1/none c d] seeded in-popup forced list-rendering autofill="elderberry" close-query="" | - | rename triggers',
		'input-registered/seeded':
			'closing "Banana" value=Banana [a b*@1/none c d] seeded in-popup forced list-rendering autofill="elderberry" close-query="" | - | rename triggers',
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
			'closing "Banana" value=Banana [a b*@1/none c d] forced list-rendering autofill="elderberry" close-query="" opening=first | consumed | focus input, open list-navigation',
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
			'closing "Banana" value=Banana [a b*@1/none c d] pending=none forced list-rendering close-query="" | - | propose Cherry none by input',
		'hidden-input-autofilled/in-collection':
			'closing "Banana" value=Banana [a b*@1/none c d] pending=none forced list-rendering close-query="" | - | propose Elderberry none by input',
		'hidden-input-focused': 'same | - | forward focus input-or-trigger',
		'clear-pressed':
			'closing "" value=Banana [a b*@1/none c d] pending=clear-press forced list-rendering autofill="elderberry" close-query="" | - | input "" clear-press, propose null clear-press by click, focus input',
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
			'closing "Banana" value=Banana [a b*@1/none c d] forced list-rendered autofill="elderberry" close-query="" | - | -',
		'list-removed':
			'closing "Banana" value=Banana [a b*@1/none c d] forced autofill="elderberry" close-query="" | - | -',
		'list-changes-rendered':
			'closing "Banana" value=Banana [a b*@1/none c d] forced list-rendered autofill="elderberry" close-query="" | - | -',
		'list-changes-rendered/label-match':
			'closing "Banana" value=Banana [a b*@1/none c d] pending=none forced list-rendered close-query="" | - | propose Date none by none',
		'popup-opened':
			'open "Banana" value=Banana [a b*@1/none c d] forced list-rendering autofill="elderberry" pointer | - | -',
		'popup-opened/keyboard':
			'open "Banana" value=Banana [a b*@1/none c d] forced list-rendering autofill="elderberry" keyboard | - | -',
		'popup-opened/given':
			'open "Cherry" value=Banana [c] seeded forced list-rendering autofill="elderberry" pointer query-changed | - | report none@-1 none',
		'popup-closed': 'same | - | -',
		'popup-hidden':
			'closed "Banana" value=Banana [a b c d] forced list-rendering autofill="elderberry" | - | report none@-1 none',
		destroyed: 'destroyed | - | -',
	},
};
