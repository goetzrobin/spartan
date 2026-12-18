import { beforeAll, describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import { type ColumnName, columns, outcomeOf, type Row, rowOf, starts } from './brn-filter-table-fixture.test';

const table: Record<Row, Record<ColumnName, string>> = {
	closed: {
		'item-registered': 'closed "a" [a b d ~c] matched was="a" groups=[fruit] | - | -',
		'item-registered/unmatched': 'closed "a" [a b ~c ~e] matched was="a" groups=[fruit] | - | -',
		'item-registered/known': 'closed "a" [a b c] matched was="a" groups=[fruit] | - | -',
		'item-changed': 'closed "a" [a ~b ~c] matched was="a" groups=[fruit] | - | -',
		'item-changed/unknown': 'same | - | -',
		'item-removed': 'closed "a" [b ~c] matched was="a" groups=[fruit] | - | -',
		'item-removed/unknown': 'same | - | -',
		'items-ordered': 'closed "a" [b a ~c] matched was="a" groups=[fruit] | - | -',
		'items-input-changed': 'closed "a" [x] matched was="a" groups=[] | - | -',
		'group-registered': 'closed "a" [a b ~c] matched was="a" groups=[fruit fruit>nuts] | - | -',
		'group-registered/known': 'same | - | -',
		'group-removed': 'closed "a" [a b ~c] matched was="a" groups=[] | - | -',
		'group-removed/unknown': 'same | - | -',
		'inputs-changed': 'same | - | -',
		'inputs-changed/filter-off': 'closed "a" [a b c] unfiltered was="a" groups=[fruit] | - | -',
		'inputs-changed/auto-always': 'same | - | -',
		'value-changed': 'closed "ch" [c ~a ~b] matched was="ch" groups=[fruit] | - | -',
		'value-changed/auto': 'closed "ch" [c ~a ~b] matched was="ch" groups=[fruit] | - | -',
		'value-changed/cleared': 'closed "" [a b c] unfiltered was="" groups=[fruit] | - | -',
		'value-changed/no-match': 'closed "zzz" [~a ~b ~c] matched was="zzz" groups=[fruit] | - | -',
		'change-accepted': 'same | - | -',
		'change-accepted/auto': 'same | - | -',
		'input-edited': 'same | - | -',
		'input-edited/empty': 'same | - | -',
		'composition-started': 'same | - | -',
		'composition-ended': 'same | - | -',
		'key-pressed': 'same | - | -',
		'key-pressed/wraps': 'same | - | -',
		'key-pressed/up': 'same | - | -',
		'key-pressed/enter': 'same | - | -',
		'key-pressed/character': 'same | - | -',
		'key-pressed/escape': 'same | - | -',
		'key-pressed/shift-tab': 'same | - | -',
		'key-pressed/composing': 'same | - | -',
		'input-focused': 'same | - | -',
		'input-focused/from-item': 'same | - | -',
		'input-focused/refocus': 'same | - | -',
		'input-blurred': 'same | - | -',
		'input-pressed': 'same | - | -',
		'input-hovered': 'same | - | -',
		'list-pointed': 'same | - | -',
		'item-hovered': 'same | - | -',
		'item-hovered/hidden': 'same | - | -',
		'item-hovered/off': 'same | - | -',
		'items-left': 'same | - | -',
		'items-left/keep': 'same | - | -',
		'clear-pressed': 'same | - | propose "" clear-press, focus input',
		'popup-opened':
			'open "a" [a*@0/keyboard b ~c] matched was="a" groups=[fruit] keyboard ring anchor=first | - | report a@0 keyboard, scroll a',
		'popup-opened/pointer': 'open "a" [a b ~c] matched was="a" groups=[fruit] pointer | - | -',
		'popup-opened/auto': 'open "a" [a b ~c] matched was="a" groups=[fruit] pointer | - | -',
		'popup-closed': 'same | - | -',
		'popup-hidden': 'same | - | -',
		'highlight-requested': 'same | - | -',
		'highlight-requested/none': 'same | - | -',
		'move-requested': 'same | - | -',
		destroyed: 'destroyed | - | -',
	},
	open: {
		'item-registered': 'open "a" [a b d ~c] matched was="a" groups=[fruit] keyboard ring | - | report none@-1 none',
		'item-registered/unmatched':
			'open "a" [a b*@1/keyboard ~c ~e] matched was="a" groups=[fruit] keyboard ring | - | -',
		'item-registered/known': 'open "a" [a b c] matched was="a" groups=[fruit] keyboard ring | - | report none@-1 none',
		'item-changed': 'open "a" [a ~b ~c] matched was="a" groups=[fruit] keyboard ring | - | report none@-1 none',
		'item-changed/unknown': 'same | - | -',
		'item-removed': 'open "a" [b ~c] matched was="a" groups=[fruit] keyboard ring | - | report none@-1 none',
		'item-removed/unknown': 'same | - | -',
		'items-ordered': 'open "a" [b a ~c] matched was="a" groups=[fruit] keyboard ring | - | report none@-1 none',
		'items-input-changed': 'open "a" [x] matched was="a" groups=[] keyboard ring | - | report none@-1 none',
		'group-registered': 'open "a" [a b*@1/keyboard ~c] matched was="a" groups=[fruit fruit>nuts] keyboard ring | - | -',
		'group-registered/known': 'same | - | -',
		'group-removed': 'open "a" [a b*@1/keyboard ~c] matched was="a" groups=[] keyboard ring | - | -',
		'group-removed/unknown': 'same | - | -',
		'inputs-changed': 'same | - | -',
		'inputs-changed/filter-off': 'open "a" [a b*@1/keyboard c] unfiltered was="a" groups=[fruit] keyboard ring | - | -',
		'inputs-changed/auto-always': 'same | - | -',
		'value-changed': 'open "ch" [c ~a ~b] matched was="ch" groups=[fruit] keyboard ring | - | report none@-1 none',
		'value-changed/auto':
			'open "ch" [c*@0/none ~a ~b] matched was="ch" groups=[fruit] keyboard ring | - | report c@0 none',
		'value-changed/cleared': 'open "" [a b c] unfiltered was="" groups=[fruit] keyboard ring | - | report none@-1 none',
		'value-changed/no-match':
			'open "zzz" [~a ~b ~c] matched was="zzz" groups=[fruit] keyboard ring | - | report none@-1 none',
		'change-accepted': 'open "a" [a b ~c] matched was="a" groups=[fruit] keyboard ring | - | report none@-1 none',
		'change-accepted/auto': 'same | - | -',
		'input-edited': 'same | - | propose "ch" input-change',
		'input-edited/empty': 'same | - | propose "" input-clear',
		'composition-started':
			'open "a" [a b*@1/keyboard ~c] matched was="a" groups=[fruit] keyboard ring composing | - | -',
		'composition-ended': 'same | - | -',
		'key-pressed':
			'open "a" [a b ~c] matched was="a" groups=[fruit] keyboard ring | navigate+prevent+stop | report none@-1 keyboard',
		'key-pressed/wraps':
			'open "a" [a*@0/keyboard b ~c] matched was="a" groups=[fruit] keyboard ring | navigate+prevent+stop | report a@0 keyboard, scroll a',
		'key-pressed/up':
			'open "a" [a*@0/keyboard b ~c] matched was="a" groups=[fruit] keyboard ring | navigate+prevent+stop | report a@0 keyboard, scroll a',
		'key-pressed/enter': 'same | activate+prevent | activate b',
		'key-pressed/character': 'same | edit+stop | -',
		'key-pressed/escape': 'same | navigate | -',
		'key-pressed/shift-tab': 'same | close+prevent+stop | -',
		'key-pressed/composing': 'same | ignore | -',
		'input-focused': 'same | - | -',
		'input-focused/from-item':
			'open "a" [a b ~c] matched was="a" groups=[fruit] keyboard ring | - | report none@-1 none',
		'input-focused/refocus': 'same | - | -',
		'input-blurred': 'open "a" [a b*@1/keyboard ~c] matched was="a" groups=[fruit] keyboard | - | -',
		'input-pressed': 'open "a" [a b*@1/keyboard ~c] matched was="a" groups=[fruit] pointer ring | - | -',
		'input-hovered': 'open "a" [a b*@1/keyboard ~c] matched was="a" groups=[fruit] pointer ring | - | focus input',
		'list-pointed': 'open "a" [a b*@1/keyboard ~c] matched was="a" groups=[fruit] pointer ring | - | -',
		'item-hovered': 'open "a" [a*@0/pointer b ~c] matched was="a" groups=[fruit] pointer ring | - | report a@0 pointer',
		'item-hovered/hidden': 'open "a" [a b*@1/keyboard ~c] matched was="a" groups=[fruit] pointer ring | - | -',
		'item-hovered/off': 'open "a" [a b*@1/keyboard ~c] matched was="a" groups=[fruit] pointer ring | - | -',
		'items-left': 'same | - | -',
		'items-left/keep': 'same | - | -',
		'clear-pressed': 'same | - | propose "" clear-press, focus input',
		'popup-opened': 'same | - | -',
		'popup-opened/pointer': 'same | - | -',
		'popup-opened/auto': 'same | - | -',
		'popup-closed': 'closing "a" [a b*@1/keyboard ~c] matched was="a" groups=[fruit] held="a" | - | -',
		'popup-hidden': 'same | - | -',
		'highlight-requested':
			'open "a" [a*@0/none b ~c] matched was="a" groups=[fruit] keyboard ring | - | report a@0 none',
		'highlight-requested/none':
			'open "a" [a b ~c] matched was="a" groups=[fruit] keyboard ring | - | report none@-1 none',
		'move-requested':
			'open "a" [a*@0/keyboard b ~c] matched was="a" groups=[fruit] keyboard ring | - | report a@0 keyboard, scroll a',
		destroyed: 'destroyed | - | -',
	},
	'open/pointed': {
		'item-registered': 'open "a" [a b d ~c] matched was="a" groups=[fruit] pointer ring | - | report none@-1 none',
		'item-registered/unmatched': 'open "a" [a*@0/pointer b ~c ~e] matched was="a" groups=[fruit] pointer ring | - | -',
		'item-registered/known': 'open "a" [a b c] matched was="a" groups=[fruit] pointer ring | - | report none@-1 none',
		'item-changed': 'open "a" [a ~b ~c] matched was="a" groups=[fruit] pointer ring | - | report none@-1 none',
		'item-changed/unknown': 'same | - | -',
		'item-removed': 'open "a" [b ~c] matched was="a" groups=[fruit] pointer ring | - | report none@-1 none',
		'item-removed/unknown': 'same | - | -',
		'items-ordered': 'open "a" [b a ~c] matched was="a" groups=[fruit] pointer ring | - | report none@-1 none',
		'items-input-changed': 'open "a" [x] matched was="a" groups=[] pointer ring | - | report none@-1 none',
		'group-registered': 'open "a" [a*@0/pointer b ~c] matched was="a" groups=[fruit fruit>nuts] pointer ring | - | -',
		'group-registered/known': 'same | - | -',
		'group-removed': 'open "a" [a*@0/pointer b ~c] matched was="a" groups=[] pointer ring | - | -',
		'group-removed/unknown': 'same | - | -',
		'inputs-changed': 'same | - | -',
		'inputs-changed/filter-off': 'open "a" [a*@0/pointer b c] unfiltered was="a" groups=[fruit] pointer ring | - | -',
		'inputs-changed/auto-always': 'same | - | -',
		'value-changed': 'open "ch" [c ~a ~b] matched was="ch" groups=[fruit] pointer ring | - | report none@-1 none',
		'value-changed/auto':
			'open "ch" [c*@0/none ~a ~b] matched was="ch" groups=[fruit] pointer ring | - | report c@0 none',
		'value-changed/cleared': 'open "" [a b c] unfiltered was="" groups=[fruit] pointer ring | - | report none@-1 none',
		'value-changed/no-match':
			'open "zzz" [~a ~b ~c] matched was="zzz" groups=[fruit] pointer ring | - | report none@-1 none',
		'change-accepted': 'open "a" [a b ~c] matched was="a" groups=[fruit] pointer ring | - | report none@-1 none',
		'change-accepted/auto': 'same | - | -',
		'input-edited': 'same | - | propose "ch" input-change',
		'input-edited/empty': 'same | - | propose "" input-clear',
		'composition-started': 'open "a" [a*@0/pointer b ~c] matched was="a" groups=[fruit] pointer ring composing | - | -',
		'composition-ended': 'same | - | -',
		'key-pressed':
			'open "a" [a b*@1/keyboard ~c] matched was="a" groups=[fruit] keyboard ring | navigate+prevent+stop | report b@1 keyboard, scroll b',
		'key-pressed/wraps':
			'open "a" [a b*@1/keyboard ~c] matched was="a" groups=[fruit] keyboard ring | navigate+prevent+stop | report b@1 keyboard, scroll b',
		'key-pressed/up':
			'open "a" [a b ~c] matched was="a" groups=[fruit] keyboard ring | navigate+prevent+stop | report none@-1 keyboard',
		'key-pressed/enter':
			'open "a" [a*@0/pointer b ~c] matched was="a" groups=[fruit] keyboard ring | activate+prevent | activate a',
		'key-pressed/character':
			'open "a" [a*@0/pointer b ~c] matched was="a" groups=[fruit] keyboard ring | edit+stop | -',
		'key-pressed/escape': 'open "a" [a*@0/pointer b ~c] matched was="a" groups=[fruit] keyboard ring | navigate | -',
		'key-pressed/shift-tab':
			'open "a" [a*@0/pointer b ~c] matched was="a" groups=[fruit] keyboard ring | close+prevent+stop | -',
		'key-pressed/composing': 'open "a" [a*@0/pointer b ~c] matched was="a" groups=[fruit] keyboard ring | ignore | -',
		'input-focused': 'same | - | -',
		'input-focused/from-item':
			'open "a" [a b ~c] matched was="a" groups=[fruit] pointer ring | - | report none@-1 none',
		'input-focused/refocus': 'same | - | -',
		'input-blurred': 'open "a" [a*@0/pointer b ~c] matched was="a" groups=[fruit] pointer | - | -',
		'input-pressed': 'same | - | -',
		'input-hovered': 'same | - | focus input',
		'list-pointed': 'same | - | -',
		'item-hovered': 'same | - | -',
		'item-hovered/hidden': 'same | - | -',
		'item-hovered/off': 'same | - | -',
		'items-left': 'open "a" [a b ~c] matched was="a" groups=[fruit] pointer ring | - | report none@-1 pointer',
		'items-left/keep': 'same | - | -',
		'clear-pressed': 'same | - | propose "" clear-press, focus input',
		'popup-opened': 'same | - | -',
		'popup-opened/pointer': 'same | - | -',
		'popup-opened/auto': 'same | - | -',
		'popup-closed': 'closing "a" [a*@0/pointer b ~c] matched was="a" groups=[fruit] held="a" | - | -',
		'popup-hidden': 'same | - | -',
		'highlight-requested': 'open "a" [a*@0/none b ~c] matched was="a" groups=[fruit] pointer ring | - | -',
		'highlight-requested/none':
			'open "a" [a b ~c] matched was="a" groups=[fruit] pointer ring | - | report none@-1 none',
		'move-requested': 'open "a" [a*@0/keyboard b ~c] matched was="a" groups=[fruit] pointer ring | - | -',
		destroyed: 'destroyed | - | -',
	},
	'open/composing': {
		'item-registered':
			'open "a" [a b d ~c] matched was="a" groups=[fruit] keyboard ring composing | - | report none@-1 none',
		'item-registered/unmatched':
			'open "a" [a b*@1/keyboard ~c ~e] matched was="a" groups=[fruit] keyboard ring composing | - | -',
		'item-registered/known':
			'open "a" [a b c] matched was="a" groups=[fruit] keyboard ring composing | - | report none@-1 none',
		'item-changed':
			'open "a" [a ~b ~c] matched was="a" groups=[fruit] keyboard ring composing | - | report none@-1 none',
		'item-changed/unknown': 'same | - | -',
		'item-removed': 'open "a" [b ~c] matched was="a" groups=[fruit] keyboard ring composing | - | report none@-1 none',
		'item-removed/unknown': 'same | - | -',
		'items-ordered':
			'open "a" [b a ~c] matched was="a" groups=[fruit] keyboard ring composing | - | report none@-1 none',
		'items-input-changed': 'open "a" [x] matched was="a" groups=[] keyboard ring composing | - | report none@-1 none',
		'group-registered':
			'open "a" [a b*@1/keyboard ~c] matched was="a" groups=[fruit fruit>nuts] keyboard ring composing | - | -',
		'group-registered/known': 'same | - | -',
		'group-removed': 'open "a" [a b*@1/keyboard ~c] matched was="a" groups=[] keyboard ring composing | - | -',
		'group-removed/unknown': 'same | - | -',
		'inputs-changed': 'same | - | -',
		'inputs-changed/filter-off':
			'open "a" [a b*@1/keyboard c] unfiltered was="a" groups=[fruit] keyboard ring composing | - | -',
		'inputs-changed/auto-always': 'same | - | -',
		'value-changed':
			'open "ch" [c ~a ~b] matched was="ch" groups=[fruit] keyboard ring composing | - | report none@-1 none',
		'value-changed/auto':
			'open "ch" [c*@0/none ~a ~b] matched was="ch" groups=[fruit] keyboard ring composing | - | report c@0 none',
		'value-changed/cleared':
			'open "" [a b c] unfiltered was="" groups=[fruit] keyboard ring composing | - | report none@-1 none',
		'value-changed/no-match':
			'open "zzz" [~a ~b ~c] matched was="zzz" groups=[fruit] keyboard ring composing | - | report none@-1 none',
		'change-accepted':
			'open "a" [a b ~c] matched was="a" groups=[fruit] keyboard ring composing | - | report none@-1 none',
		'change-accepted/auto': 'same | - | -',
		'input-edited': 'same | - | -',
		'input-edited/empty': 'same | - | -',
		'composition-started': 'same | - | -',
		'composition-ended':
			'open "a" [a b*@1/keyboard ~c] matched was="a" groups=[fruit] keyboard ring | - | propose "ch" input-change',
		'key-pressed':
			'open "a" [a b ~c] matched was="a" groups=[fruit] keyboard ring composing | navigate+prevent+stop | report none@-1 keyboard',
		'key-pressed/wraps':
			'open "a" [a*@0/keyboard b ~c] matched was="a" groups=[fruit] keyboard ring composing | navigate+prevent+stop | report a@0 keyboard, scroll a',
		'key-pressed/up':
			'open "a" [a*@0/keyboard b ~c] matched was="a" groups=[fruit] keyboard ring composing | navigate+prevent+stop | report a@0 keyboard, scroll a',
		'key-pressed/enter': 'same | activate+prevent | activate b',
		'key-pressed/character': 'same | edit+stop | -',
		'key-pressed/escape': 'same | navigate | -',
		'key-pressed/shift-tab': 'same | close+prevent+stop | -',
		'key-pressed/composing': 'same | ignore | -',
		'input-focused': 'same | - | -',
		'input-focused/from-item':
			'open "a" [a b ~c] matched was="a" groups=[fruit] keyboard ring composing | - | report none@-1 none',
		'input-focused/refocus': 'same | - | -',
		'input-blurred': 'open "a" [a b*@1/keyboard ~c] matched was="a" groups=[fruit] keyboard composing | - | -',
		'input-pressed': 'open "a" [a b*@1/keyboard ~c] matched was="a" groups=[fruit] pointer ring composing | - | -',
		'input-hovered':
			'open "a" [a b*@1/keyboard ~c] matched was="a" groups=[fruit] pointer ring composing | - | focus input',
		'list-pointed': 'open "a" [a b*@1/keyboard ~c] matched was="a" groups=[fruit] pointer ring composing | - | -',
		'item-hovered':
			'open "a" [a*@0/pointer b ~c] matched was="a" groups=[fruit] pointer ring composing | - | report a@0 pointer',
		'item-hovered/hidden':
			'open "a" [a b*@1/keyboard ~c] matched was="a" groups=[fruit] pointer ring composing | - | -',
		'item-hovered/off': 'open "a" [a b*@1/keyboard ~c] matched was="a" groups=[fruit] pointer ring composing | - | -',
		'items-left': 'same | - | -',
		'items-left/keep': 'same | - | -',
		'clear-pressed': 'same | - | propose "" clear-press, focus input',
		'popup-opened': 'same | - | -',
		'popup-opened/pointer': 'same | - | -',
		'popup-opened/auto': 'same | - | -',
		'popup-closed': 'closing "a" [a b*@1/keyboard ~c] matched was="a" groups=[fruit] held="a" | - | -',
		'popup-hidden': 'same | - | -',
		'highlight-requested':
			'open "a" [a*@0/none b ~c] matched was="a" groups=[fruit] keyboard ring composing | - | report a@0 none',
		'highlight-requested/none':
			'open "a" [a b ~c] matched was="a" groups=[fruit] keyboard ring composing | - | report none@-1 none',
		'move-requested':
			'open "a" [a*@0/keyboard b ~c] matched was="a" groups=[fruit] keyboard ring composing | - | report a@0 keyboard, scroll a',
		destroyed: 'destroyed | - | -',
	},
	closing: {
		'item-registered': 'closing "a" [a b d ~c] matched was="a" groups=[fruit] held="a" | - | report none@-1 none',
		'item-registered/unmatched': 'closing "a" [a b*@1/keyboard ~c ~e] matched was="a" groups=[fruit] held="a" | - | -',
		'item-registered/known': 'closing "a" [a b c] matched was="a" groups=[fruit] held="a" | - | report none@-1 none',
		'item-changed': 'closing "a" [a ~b ~c] matched was="a" groups=[fruit] held="a" | - | report none@-1 none',
		'item-changed/unknown': 'same | - | -',
		'item-removed': 'closing "a" [b ~c] matched was="a" groups=[fruit] held="a" | - | report none@-1 none',
		'item-removed/unknown': 'same | - | -',
		'items-ordered': 'closing "a" [b a ~c] matched was="a" groups=[fruit] held="a" | - | report none@-1 none',
		'items-input-changed': 'closing "a" [x] matched was="a" groups=[] held="a" | - | report none@-1 none',
		'group-registered': 'closing "a" [a b*@1/keyboard ~c] matched was="a" groups=[fruit fruit>nuts] held="a" | - | -',
		'group-registered/known': 'same | - | -',
		'group-removed': 'closing "a" [a b*@1/keyboard ~c] matched was="a" groups=[] held="a" | - | -',
		'group-removed/unknown': 'same | - | -',
		'inputs-changed': 'same | - | -',
		'inputs-changed/filter-off': 'closing "a" [a b*@1/keyboard c] unfiltered was="a" groups=[fruit] held="a" | - | -',
		'inputs-changed/auto-always': 'same | - | -',
		'value-changed': 'closing "ch" [a b*@1/keyboard ~c] matched was="a" groups=[fruit] held="a" | - | -',
		'value-changed/auto': 'closing "ch" [a b*@1/keyboard ~c] matched was="a" groups=[fruit] held="a" | - | -',
		'value-changed/cleared': 'closing "" [a b*@1/keyboard ~c] matched was="a" groups=[fruit] held="a" | - | -',
		'value-changed/no-match': 'closing "zzz" [a b*@1/keyboard ~c] matched was="a" groups=[fruit] held="a" | - | -',
		'change-accepted': 'same | - | -',
		'change-accepted/auto': 'same | - | -',
		'input-edited': 'same | - | -',
		'input-edited/empty': 'same | - | -',
		'composition-started': 'same | - | -',
		'composition-ended': 'same | - | -',
		'key-pressed': 'same | - | -',
		'key-pressed/wraps': 'same | - | -',
		'key-pressed/up': 'same | - | -',
		'key-pressed/enter': 'same | - | -',
		'key-pressed/character': 'same | - | -',
		'key-pressed/escape': 'same | - | -',
		'key-pressed/shift-tab': 'same | - | -',
		'key-pressed/composing': 'same | - | -',
		'input-focused': 'same | - | -',
		'input-focused/from-item': 'same | - | -',
		'input-focused/refocus': 'same | - | -',
		'input-blurred': 'same | - | -',
		'input-pressed': 'same | - | -',
		'input-hovered': 'same | - | -',
		'list-pointed': 'same | - | -',
		'item-hovered': 'same | - | -',
		'item-hovered/hidden': 'same | - | -',
		'item-hovered/off': 'same | - | -',
		'items-left': 'same | - | -',
		'items-left/keep': 'same | - | -',
		'clear-pressed': 'same | - | propose "" clear-press, focus input',
		'popup-opened':
			'open "a" [a*@0/keyboard b ~c] matched was="a" groups=[fruit] keyboard ring anchor=first | - | propose "" popup-close, report a@0 keyboard, scroll a',
		'popup-opened/pointer':
			'open "a" [a b ~c] matched was="a" groups=[fruit] pointer | - | propose "" popup-close, report none@-1 none',
		'popup-opened/auto':
			'open "a" [a b ~c] matched was="a" groups=[fruit] pointer | - | propose "" popup-close, report none@-1 none',
		'popup-closed': 'same | - | -',
		'popup-hidden':
			'closed "a" [a b ~c] matched was="a" groups=[fruit] | - | propose "" popup-close, report none@-1 none',
		'highlight-requested': 'same | - | -',
		'highlight-requested/none': 'same | - | -',
		'move-requested': 'same | - | -',
		destroyed: 'destroyed | - | propose "" popup-close',
	},
	destroyed: {
		'item-registered': 'same | - | -',
		'item-registered/unmatched': 'same | - | -',
		'item-registered/known': 'same | - | -',
		'item-changed': 'same | - | -',
		'item-changed/unknown': 'same | - | -',
		'item-removed': 'same | - | -',
		'item-removed/unknown': 'same | - | -',
		'items-ordered': 'same | - | -',
		'items-input-changed': 'same | - | -',
		'group-registered': 'same | - | -',
		'group-registered/known': 'same | - | -',
		'group-removed': 'same | - | -',
		'group-removed/unknown': 'same | - | -',
		'inputs-changed': 'same | - | -',
		'inputs-changed/filter-off': 'same | - | -',
		'inputs-changed/auto-always': 'same | - | -',
		'value-changed': 'same | - | -',
		'value-changed/auto': 'same | - | -',
		'value-changed/cleared': 'same | - | -',
		'value-changed/no-match': 'same | - | -',
		'change-accepted': 'same | - | -',
		'change-accepted/auto': 'same | - | -',
		'input-edited': 'same | - | -',
		'input-edited/empty': 'same | - | -',
		'composition-started': 'same | - | -',
		'composition-ended': 'same | - | -',
		'key-pressed': 'same | - | -',
		'key-pressed/wraps': 'same | - | -',
		'key-pressed/up': 'same | - | -',
		'key-pressed/enter': 'same | - | -',
		'key-pressed/character': 'same | - | -',
		'key-pressed/escape': 'same | - | -',
		'key-pressed/shift-tab': 'same | - | -',
		'key-pressed/composing': 'same | - | -',
		'input-focused': 'same | - | -',
		'input-focused/from-item': 'same | - | -',
		'input-focused/refocus': 'same | - | -',
		'input-blurred': 'same | - | -',
		'input-pressed': 'same | - | -',
		'input-hovered': 'same | - | -',
		'list-pointed': 'same | - | -',
		'item-hovered': 'same | - | -',
		'item-hovered/hidden': 'same | - | -',
		'item-hovered/off': 'same | - | -',
		'items-left': 'same | - | -',
		'items-left/keep': 'same | - | -',
		'clear-pressed': 'same | - | -',
		'popup-opened': 'same | - | -',
		'popup-opened/pointer': 'same | - | -',
		'popup-opened/auto': 'same | - | -',
		'popup-closed': 'same | - | -',
		'popup-hidden': 'same | - | -',
		'highlight-requested': 'same | - | -',
		'highlight-requested/none': 'same | - | -',
		'move-requested': 'same | - | -',
		destroyed: 'same | - | -',
	},
};

function declared(modelSource: string, typeName: string, discriminant: 'kind' | 'type'): string[] {
	const start = modelSource.indexOf(`export type ${typeName}<`);
	if (start === -1) throw new Error(`${typeName} is not declared in brn-filter-model.ts`);
	const end = modelSource.indexOf('\n\n', start);
	const block = modelSource.slice(start, end === -1 ? undefined : end);
	const found = [...block.matchAll(new RegExp(`\\b${discriminant}: '([^']+)'`, 'g'))].map((match) => match[1] ?? '');
	return [...new Set(found)].sort();
}

function typeOf(column: string): string {
	return column.split('/')[0] ?? column;
}

describe('filter transition table', () => {
	for (const row of Object.keys(table) as Row[]) {
		describe(row, () => {
			for (const column of Object.keys(table[row]) as ColumnName[]) {
				test(column, () => {
					expect(outcomeOf(row, column)).toBe(table[row][column]);
				});
			}
		});
	}

	describe('coverage', () => {
		let stateKinds: string[] = [];
		let eventTypes: string[] = [];

		beforeAll(async () => {
			const source = await commands.readFile('filter-next/src/lib/model/brn-filter-model.ts');
			stateKinds = declared(source, 'BrnFilterState', 'kind');
			eventTypes = declared(source, 'BrnFilterEvent', 'type');
		});

		it('reads the declared kinds and event types', () => {
			expect(stateKinds).toEqual(['closed', 'closing', 'destroyed', 'open']);
			expect(eventTypes.length).toBeGreaterThan(0);
		});

		it('has a row for every state kind, for a pointer highlight and for a composition in progress', () => {
			expect(Object.keys(table).sort()).toEqual([...stateKinds, 'open/pointed', 'open/composing'].sort());
		});

		it('has a representative state of the right kind for every row', () => {
			expect(Object.entries(starts).map(([row, state]) => [row, rowOf(state)])).toEqual(
				Object.keys(starts).map((row) => [row, row]),
			);
		});

		it('has a column for every event type, and every row has every column', () => {
			expect([...new Set(Object.keys(columns).map(typeOf))].sort()).toEqual(eventTypes);
			expect(Object.entries(columns).map(([column, sent]) => [column, sent.event.type])).toEqual(
				Object.keys(columns).map((column) => [column, typeOf(column)]),
			);
			for (const row of Object.keys(table) as Row[]) expect(Object.keys(table[row])).toEqual(Object.keys(columns));
		});
	});
});
