import { brnCollapsibleWaitEndEvent } from '@spartan-ng/brain/collapsible-next';
import { brnPx } from '@spartan-ng/brain/core';
import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import {
	brnAccordionAnyOpen,
	brnAccordionIndexOf,
	brnAccordionItemLocked,
	brnAccordionItemOpen,
	brnAccordionPanelOf,
	brnAccordionTriggerId,
	brnAccordionValueOf,
} from './brn-accordion-derived';
import { brnInitialAccordionState } from './brn-accordion-model';
import { brnAccordionPanelEventOf } from './brn-accordion-parts';
import { nextBrnAccordionState } from './brn-accordion-steps';
import {
	type ColumnName,
	columns,
	context,
	outcomeOf,
	panels,
	PROPOSAL,
	type Row,
	run,
	starts,
	type TestEvent,
	type TestRefs,
} from './brn-accordion-table-fixture.test';

const table: Record<Row, Record<ColumnName, string>> = {
	settled: {
		initialized: 'settled | {"value":["a"]} | []',
		'initialized/keep-mounted-ignored':
			'settled | {"value":[],"hiddenUntilFound":true,"keepMounted":false} | [{"type":"warn-root-kept-mounted"}]',
		'value-input-changed': 'settled | {"value":["a"]} | []',
		'value-input-changed/empty': 'settled | {"value":[]} | []',
		'value-input-changed/unbound': 'settled | {} | []',
		'defaults-input-changed': 'settled | {"hiddenUntilFound":true} | []',
		'defaults-input-changed/keep-mounted': 'settled | {"keepMounted":true} | []',
		'defaults-input-changed/keep-mounted-ignored':
			'settled | {"hiddenUntilFound":true,"keepMounted":false} | [{"type":"warn-root-kept-mounted"}]',
		'item-attached':
			'settled | {"entries":{"order":"c","c":{"item":"c","value":"c","disabled":false,"trigger":{"kind":"unregistered"},"hiddenUntilFound":null,"keepMounted":null,"lazies":[],"panel":"closed"}}} | []',
		'item-attached/again':
			'settled | {"entries":{"order":"a","a":{"item":"a","value":"a","disabled":false,"trigger":{"kind":"unregistered"},"hiddenUntilFound":null,"keepMounted":null,"lazies":[],"panel":"closed"}}} | []',
		'item-input-changed': 'settled | {} | []',
		'item-input-changed/value': 'settled | {} | []',
		'item-input-changed/unknown': 'settled | {} | []',
		'item-detached': 'settled | {} | []',
		'item-detached/closed': 'settled | {} | []',
		'item-detached/unknown': 'settled | {} | []',
		'items-ordered': 'settled | {} | []',
		'items-ordered/same': 'settled | {} | []',
		'trigger-attached': 'settled | {} | []',
		'trigger-input-changed': 'settled | {} | []',
		'trigger-input-changed/disabled': 'settled | {} | []',
		'trigger-input-changed/other': 'settled | {} | []',
		'trigger-detached': 'settled | {} | []',
		'trigger-detached/other': 'settled | {} | []',
		'trigger-key-pressed': 'settled | {} | []',
		'trigger-key-pressed/next': 'settled | {} | []',
		'trigger-key-pressed/next-wraps':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tc"}]',
		'trigger-key-pressed/previous': 'settled | {} | []',
		'trigger-key-pressed/previous-wraps': 'settled | {} | []',
		'trigger-key-pressed/home':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tc"}]',
		'trigger-key-pressed/end': 'settled | {} | []',
		'trigger-key-pressed/page-up':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tc"}]',
		'trigger-key-pressed/page-down': 'settled | {} | []',
		'trigger-key-pressed/cross-axis': 'settled | {} | []',
		'trigger-key-pressed/horizontal': 'settled | {} | []',
		'trigger-key-pressed/horizontal-back': 'settled | {} | []',
		'trigger-key-pressed/horizontal-rtl': 'settled | {} | []',
		'trigger-key-pressed/horizontal-rtl-back': 'settled | {} | []',
		'trigger-key-pressed/horizontal-cross-axis': 'settled | {} | []',
		'trigger-key-pressed/modified': 'settled | {} | []',
		'trigger-key-pressed/cancelled': 'settled | {} | []',
		'trigger-key-pressed/skips-disabled-item': 'settled | {} | []',
		'trigger-key-pressed/skips-disabled-trigger': 'settled | {} | []',
		'trigger-key-pressed/skips-detached-trigger': 'settled | {} | []',
		'trigger-key-pressed/accordion-disabled': 'settled | {} | []',
		'trigger-key-pressed/other-trigger': 'settled | {} | []',
		'trigger-key-pressed/unknown': 'settled | {} | []',
		'panel-attached': 'settled | {} | []',
		'panel-attached/hidden-until-found': 'settled | {} | []',
		'panel-attached/hidden-until-found-unmounting': 'settled | {} | []',
		'panel-attached/visible-under-root-hidden-until-found': 'settled | {} | []',
		'panel-attached/second': 'settled | {} | []',
		'panel-attached/unknown': 'settled | {} | []',
		'panel-input-changed': 'settled | {} | []',
		'panel-input-changed/hidden-until-found': 'settled | {} | []',
		'panel-input-changed/other': 'settled | {} | []',
		'panel-detached': 'settled | {} | []',
		'panel-detached/visible-under-root-hidden-until-found': 'settled | {} | []',
		'panel-detached/other': 'settled | {} | []',
		'presence-attached': 'settled | {} | []',
		'presence-attached/root-hidden-until-found': 'settled | {} | []',
		'presence-attached/root-unmounting-panel-hidden-until-found': 'settled | {} | []',
		'presence-attached/keep-mounted': 'settled | {} | []',
		'presence-input-changed': 'settled | {} | []',
		'presence-input-changed/other': 'settled | {} | []',
		'presence-detached': 'settled | {} | []',
		'presence-detached/other': 'settled | {} | []',
		'lazy-attached': 'settled | {} | []',
		'lazy-attached/open': 'settled | {} | []',
		'lazy-attached/again': 'settled | {} | []',
		'lazy-attached/unknown': 'settled | {} | []',
		'lazy-due': 'settled | {} | []',
		'lazy-due/created': 'settled | {} | []',
		'lazy-due/other': 'settled | {} | []',
		'lazy-due/unknown': 'settled | {} | []',
		'lazy-detached': 'settled | {} | []',
		'lazy-detached/other': 'settled | {} | []',
		'panel-event/trigger-pressed': 'settled | {} | []',
		'panel-event/trigger-pressed-open': 'settled | {} | []',
		'panel-event/trigger-pressed-trigger-disabled': 'settled | {} | []',
		'panel-event/trigger-pressed-disabled': 'settled | {} | []',
		'panel-event/trigger-pressed-item-disabled': 'settled | {} | []',
		'panel-event/trigger-pressed-locked': 'settled | {} | []',
		'panel-event/trigger-pressed-unknown': 'settled | {} | []',
		'panel-event/program-toggle': 'settled | {} | []',
		'panel-event/trigger-toggle': 'settled | {} | []',
		'panel-event/trigger-toggle-trigger-disabled': 'settled | {} | []',
		'panel-event/change-announced-already-open': 'settled | {} | []',
		'panel-event/change-announced-single-holding-two': 'settled | {} | []',
		'panel-event/change-announced': 'settled | {} | []',
		'panel-event/change-announced-multiple': 'settled | {} | []',
		'panel-event/change-announced-stale': 'settled | {} | []',
		'panel-event/change-cancelled': 'settled | {} | []',
		'panel-event/change-announced-second': 'settled | {} | []',
		'panel-event/mount-due': 'settled | {} | []',
		'panel-event/mount-due-created': 'settled | {} | []',
		'panel-event/unmount-due': 'settled | {} | []',
		'panel-event/match-found': 'settled | {} | []',
		'panel-event/match-found-disabled': 'settled | {} | []',
		'panel-event/content-changed': 'settled | {} | []',
		'item-open-requested': 'settled | {} | []',
		'item-open-requested/same': 'settled | {} | []',
		'item-open-requested/disabled': 'settled | {} | []',
		'item-open-requested/unknown': 'settled | {} | []',
		'all-open-requested': 'settled | {} | [{"type":"warn-open-all-single"}]',
		'all-open-requested/multiple': 'settled | {} | []',
		'all-open-requested/close': 'settled | {} | []',
		'all-open-requested/close-locked': 'settled | {} | []',
		'all-open-requested/disabled': 'settled | {} | []',
		'value-change-cancelled': 'settled | {} | []',
		'value-change-cancelled/stale': 'settled | {} | []',
		'value-change-announced': 'settled | {} | []',
		'value-change-announced/controlled': 'settled | {} | []',
		'value-change-announced/item-gone': 'settled | {} | []',
		'value-change-announced/stale': 'settled | {} | []',
		destroyed: 'destroyed | {"kind":"destroyed"} | []',
	},
	'settled/items': {
		initialized:
			'settled | {"value":["a"],"entries":{"a":{"lazies":[{"lazy":"la","view":"queued"}],"panel":{"presence":{"kind":"attached","presence":"ra","keepMounted":false,"view":"queued"},"kind":"open","mountAnimation":"suppressed","held":[]}},"b":{"panel":{"change":1,"kind":"closing","extent":{"kind":"auto"},"starting":false}}}} | [{"type":"panel-command","item":"a","command":{"type":"queue-mount","presence":"ra"}},{"type":"queue-lazy","item":"a","lazy":"la"},{"type":"panel-command","item":"a","command":{"type":"suppress-animation","panel":"pa"}},{"type":"panel-command","item":"b","command":{"type":"measure-panel","change":1,"purpose":"closing"}}]',
		'initialized/keep-mounted-ignored':
			'settled | {"value":[],"hiddenUntilFound":true,"keepMounted":false,"entries":{"a":{"panel":{"panel":{"kind":"attached","panel":"pa","id":null,"hiddenUntilFound":true,"others":[]},"presence":{"kind":"attached","presence":"ra","keepMounted":true,"view":"queued"}}},"b":{"panel":{"change":1,"panel":{"kind":"attached","panel":"pb","id":null,"hiddenUntilFound":true,"others":[]},"presence":{"kind":"attached","presence":"rb","keepMounted":true,"view":"created"},"kind":"closing","extent":{"kind":"auto"},"starting":false}}}} | [{"type":"panel-command","item":"a","command":{"type":"queue-mount","presence":"ra"}},{"type":"warn-root-kept-mounted"},{"type":"panel-command","item":"b","command":{"type":"measure-panel","change":1,"purpose":"closing"}}]',
		'value-input-changed':
			'settled | {"value":["a"],"entries":{"a":{"lazies":[{"lazy":"la","view":"queued"}],"panel":{"change":1,"presence":{"kind":"attached","presence":"ra","keepMounted":false,"view":"queued"},"kind":"opening","instant":false}},"b":{"panel":{"change":1,"kind":"closing","extent":{"kind":"auto"},"starting":false}}}} | [{"type":"panel-command","item":"a","command":{"type":"queue-mount","presence":"ra"}},{"type":"queue-lazy","item":"a","lazy":"la"},{"type":"panel-command","item":"a","command":{"type":"measure-panel","change":1,"purpose":"opening"}},{"type":"panel-command","item":"b","command":{"type":"measure-panel","change":1,"purpose":"closing"}}]',
		'value-input-changed/empty':
			'settled | {"value":[],"entries":{"b":{"panel":{"change":1,"kind":"closing","extent":{"kind":"auto"},"starting":false}}}} | [{"type":"panel-command","item":"b","command":{"type":"measure-panel","change":1,"purpose":"closing"}}]',
		'value-input-changed/unbound': 'settled | {} | []',
		'defaults-input-changed':
			'settled | {"hiddenUntilFound":true,"entries":{"a":{"panel":{"panel":{"kind":"attached","panel":"pa","id":null,"hiddenUntilFound":true,"others":[]},"presence":{"kind":"attached","presence":"ra","keepMounted":true,"view":"queued"}}},"b":{"panel":{"panel":{"kind":"attached","panel":"pb","id":null,"hiddenUntilFound":true,"others":[]},"presence":{"kind":"attached","presence":"rb","keepMounted":true,"view":"created"}}}}} | [{"type":"panel-command","item":"a","command":{"type":"queue-mount","presence":"ra"}}]',
		'defaults-input-changed/keep-mounted':
			'settled | {"keepMounted":true,"entries":{"a":{"panel":{"presence":{"kind":"attached","presence":"ra","keepMounted":true,"view":"queued"}}},"b":{"panel":{"presence":{"kind":"attached","presence":"rb","keepMounted":true,"view":"created"}}}}} | [{"type":"panel-command","item":"a","command":{"type":"queue-mount","presence":"ra"}}]',
		'defaults-input-changed/keep-mounted-ignored':
			'settled | {"hiddenUntilFound":true,"keepMounted":false,"entries":{"a":{"panel":{"panel":{"kind":"attached","panel":"pa","id":null,"hiddenUntilFound":true,"others":[]},"presence":{"kind":"attached","presence":"ra","keepMounted":true,"view":"queued"}}},"b":{"panel":{"panel":{"kind":"attached","panel":"pb","id":null,"hiddenUntilFound":true,"others":[]},"presence":{"kind":"attached","presence":"rb","keepMounted":true,"view":"created"}}}}} | [{"type":"panel-command","item":"a","command":{"type":"queue-mount","presence":"ra"}},{"type":"warn-root-kept-mounted"}]',
		'item-attached':
			'settled | {"entries":{"order":"a,b,c","c":{"item":"c","value":"c","disabled":false,"trigger":{"kind":"unregistered"},"hiddenUntilFound":null,"keepMounted":null,"lazies":[],"panel":"closed"}}} | []',
		'item-attached/again': 'settled | {} | []',
		'item-input-changed': 'settled | {"entries":{"a":{"disabled":true}}} | []',
		'item-input-changed/value':
			'settled | {"entries":{"b":{"value":"z","panel":{"change":1,"kind":"closing","extent":{"kind":"auto"},"starting":false}}}} | [{"type":"panel-command","item":"b","command":{"type":"measure-panel","change":1,"purpose":"closing"}}]',
		'item-input-changed/unknown': 'settled | {} | []',
		'item-detached': 'settled | {"entries":{"order":"a"}} | []',
		'item-detached/closed': 'settled | {"entries":{"order":"b"}} | []',
		'item-detached/unknown': 'settled | {} | []',
		'items-ordered': 'settled | {"entries":{"order":"b,a"}} | []',
		'items-ordered/same': 'settled | {} | []',
		'trigger-attached':
			'settled | {"entries":{"a":{"trigger":{"kind":"attached","trigger":"second","id":"custom","disabled":false}}}} | []',
		'trigger-input-changed':
			'settled | {"entries":{"a":{"trigger":{"kind":"attached","trigger":"ta","id":"renamed","disabled":false}}}} | []',
		'trigger-input-changed/disabled':
			'settled | {"entries":{"a":{"trigger":{"kind":"attached","trigger":"ta","id":null,"disabled":true}}}} | []',
		'trigger-input-changed/other': 'settled | {} | []',
		'trigger-detached': 'settled | {"entries":{"a":{"trigger":{"kind":"detached"}}}} | []',
		'trigger-detached/other': 'settled | {} | []',
		'trigger-key-pressed': 'settled | {} | []',
		'trigger-key-pressed/next':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tb"}]',
		'trigger-key-pressed/next-wraps':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"ta"}]',
		'trigger-key-pressed/previous':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"ta"}]',
		'trigger-key-pressed/previous-wraps':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tc"}]',
		'trigger-key-pressed/home':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"ta"}]',
		'trigger-key-pressed/end':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tc"}]',
		'trigger-key-pressed/page-up':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"ta"}]',
		'trigger-key-pressed/page-down':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tc"}]',
		'trigger-key-pressed/cross-axis': 'settled | {} | []',
		'trigger-key-pressed/horizontal':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tb"}]',
		'trigger-key-pressed/horizontal-back':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tc"}]',
		'trigger-key-pressed/horizontal-rtl':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tc"}]',
		'trigger-key-pressed/horizontal-rtl-back':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tb"}]',
		'trigger-key-pressed/horizontal-cross-axis': 'settled | {} | []',
		'trigger-key-pressed/modified': 'settled | {} | []',
		'trigger-key-pressed/cancelled': 'settled | {} | []',
		'trigger-key-pressed/skips-disabled-item':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tc"}]',
		'trigger-key-pressed/skips-disabled-trigger':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tc"}]',
		'trigger-key-pressed/skips-detached-trigger':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tc"}]',
		'trigger-key-pressed/accordion-disabled': 'settled | {} | [{"type":"prevent-key-default","source":"keydown"}]',
		'trigger-key-pressed/other-trigger': 'settled | {} | []',
		'trigger-key-pressed/unknown': 'settled | {} | []',
		'panel-attached':
			'settled | {"entries":{"a":{"panel":{"panel":{"kind":"attached","panel":"q","id":"custom","hiddenUntilFound":false,"others":[]}}}}} | []',
		'panel-attached/hidden-until-found':
			'settled | {"entries":{"a":{"hiddenUntilFound":true,"panel":{"panel":{"kind":"attached","panel":"q","id":null,"hiddenUntilFound":true,"others":[]},"presence":{"kind":"attached","presence":"ra","keepMounted":true,"view":"queued"}}}}} | [{"type":"panel-command","item":"a","command":{"type":"queue-mount","presence":"ra"}}]',
		'panel-attached/hidden-until-found-unmounting':
			'settled | {"entries":{"a":{"hiddenUntilFound":true,"panel":{"panel":{"kind":"attached","panel":"q","id":null,"hiddenUntilFound":true,"others":[]},"presence":{"kind":"attached","presence":"ra","keepMounted":false,"view":"queued"}}}}} | [{"type":"panel-command","item":"a","command":{"type":"queue-mount","presence":"ra"}},{"type":"panel-command","item":"a","command":{"type":"warn-kept-mounted"}}]',
		'panel-attached/visible-under-root-hidden-until-found':
			'settled | {"entries":{"a":{"hiddenUntilFound":false,"panel":{"panel":{"kind":"attached","panel":"q","id":null,"hiddenUntilFound":false,"others":[]},"presence":{"kind":"attached","presence":"ra","keepMounted":false,"view":"removing"}}}}} | [{"type":"panel-command","item":"a","command":{"type":"queue-unmount","presence":"ra"}}]',
		'panel-attached/second':
			'settled | {"entries":{"a":{"panel":{"panel":{"kind":"attached","panel":"pa","id":null,"hiddenUntilFound":false,"others":[{"panel":"q","id":null,"hiddenUntilFound":true}]}}}}} | [{"type":"panel-command","item":"a","command":{"type":"report-second-panel","attached":"pa","rejected":"q"}}]',
		'panel-attached/unknown': 'settled | {} | []',
		'panel-input-changed':
			'settled | {"entries":{"a":{"panel":{"panel":{"kind":"attached","panel":"pa","id":"renamed","hiddenUntilFound":false,"others":[]}}}}} | []',
		'panel-input-changed/hidden-until-found':
			'settled | {"entries":{"a":{"hiddenUntilFound":true,"panel":{"panel":{"kind":"attached","panel":"pa","id":null,"hiddenUntilFound":true,"others":[]},"presence":{"kind":"attached","presence":"ra","keepMounted":true,"view":"queued"}}}}} | [{"type":"panel-command","item":"a","command":{"type":"queue-mount","presence":"ra"}}]',
		'panel-input-changed/other': 'settled | {} | []',
		'panel-detached': 'settled | {"entries":{"a":{"panel":{"panel":{"kind":"detached"}}}}} | []',
		'panel-detached/visible-under-root-hidden-until-found':
			'settled | {"entries":{"a":{"panel":{"panel":{"kind":"detached"}}}}} | []',
		'panel-detached/other': 'settled | {} | []',
		'presence-attached':
			'settled | {"entries":{"a":{"panel":{"presence":{"kind":"attached","presence":"s","keepMounted":false,"view":"absent"}}}}} | []',
		'presence-attached/root-hidden-until-found':
			'settled | {"entries":{"a":{"panel":{"presence":{"kind":"attached","presence":"s","keepMounted":true,"view":"queued"}}}}} | [{"type":"panel-command","item":"a","command":{"type":"queue-mount","presence":"s"}}]',
		'presence-attached/root-unmounting-panel-hidden-until-found':
			'settled | {"entries":{"a":{"panel":{"presence":{"kind":"attached","presence":"s","keepMounted":false,"view":"queued"}}}}} | [{"type":"panel-command","item":"a","command":{"type":"queue-mount","presence":"s"}}]',
		'presence-attached/keep-mounted':
			'settled | {"entries":{"a":{"keepMounted":true,"panel":{"presence":{"kind":"attached","presence":"s","keepMounted":true,"view":"queued"}}}}} | [{"type":"panel-command","item":"a","command":{"type":"queue-mount","presence":"s"}}]',
		'presence-input-changed':
			'settled | {"entries":{"a":{"keepMounted":true,"panel":{"presence":{"kind":"attached","presence":"ra","keepMounted":true,"view":"queued"}}}}} | [{"type":"panel-command","item":"a","command":{"type":"queue-mount","presence":"ra"}}]',
		'presence-input-changed/other': 'settled | {} | []',
		'presence-detached': 'settled | {"entries":{"a":{"panel":{"presence":{"kind":"none"}}}}} | []',
		'presence-detached/other': 'settled | {} | []',
		'lazy-attached':
			'settled | {"entries":{"a":{"lazies":[{"lazy":"la","view":"absent"},{"lazy":"m","view":"absent"}]}}} | []',
		'lazy-attached/open':
			'settled | {"entries":{"b":{"lazies":[{"lazy":"lb","view":"created"},{"lazy":"m","view":"queued"}]}}} | [{"type":"queue-lazy","item":"b","lazy":"m"}]',
		'lazy-attached/again': 'settled | {} | []',
		'lazy-attached/unknown': 'settled | {} | []',
		'lazy-due': 'settled | {} | []',
		'lazy-due/created': 'settled | {} | []',
		'lazy-due/other': 'settled | {} | []',
		'lazy-due/unknown': 'settled | {} | []',
		'lazy-detached': 'settled | {"entries":{"a":{"lazies":[]}}} | []',
		'lazy-detached/other': 'settled | {} | []',
		'panel-event/trigger-pressed':
			'settled | {"entries":{"a":{"panel":{"announced":1,"proposal":{"kind":"pending","id":0,"expanded":true,"reason":"trigger-press","origin":"press","source":"click"}}}}} | [{"type":"panel-command","item":"a","command":{"type":"announce-change","proposal":0,"expanded":true,"reason":"trigger-press","source":"click"}}]',
		'panel-event/trigger-pressed-open':
			'settled | {"entries":{"b":{"panel":{"announced":1,"proposal":{"kind":"pending","id":0,"expanded":false,"reason":"trigger-press","origin":"press","source":"click"}}}}} | [{"type":"panel-command","item":"b","command":{"type":"announce-change","proposal":0,"expanded":false,"reason":"trigger-press","source":"click"}}]',
		'panel-event/trigger-pressed-trigger-disabled': 'settled | {} | []',
		'panel-event/trigger-pressed-disabled': 'settled | {} | []',
		'panel-event/trigger-pressed-item-disabled': 'settled | {} | []',
		'panel-event/trigger-pressed-locked': 'settled | {} | []',
		'panel-event/trigger-pressed-unknown': 'settled | {} | []',
		'panel-event/program-toggle':
			'settled | {"entries":{"b":{"panel":{"announced":1,"proposal":{"kind":"pending","id":0,"expanded":false,"reason":"none","origin":"press","source":"code"}}}}} | [{"type":"panel-command","item":"b","command":{"type":"announce-change","proposal":0,"expanded":false,"reason":"none","source":"code"}}]',
		'panel-event/trigger-toggle':
			'settled | {"entries":{"b":{"panel":{"announced":1,"proposal":{"kind":"pending","id":0,"expanded":false,"reason":"none","origin":"press","source":"code"}}}}} | [{"type":"panel-command","item":"b","command":{"type":"announce-change","proposal":0,"expanded":false,"reason":"none","source":"code"}}]',
		'panel-event/trigger-toggle-trigger-disabled': 'settled | {} | []',
		'panel-event/change-announced-already-open': 'settled | {} | []',
		'panel-event/change-announced-single-holding-two':
			'proposing | {"kind":"proposing","announced":1,"proposal":{"id":0,"value":[],"reason":"trigger-press","source":"click","changes":[{"item":"b","expanded":false}]},"entries":{"b":{"panel":{"proposal":{"kind":"none"}}}}} | [{"type":"announce-value-change","proposal":0,"value":[],"reason":"trigger-press","source":"click"}]',
		'panel-event/change-announced': 'settled | {} | []',
		'panel-event/change-announced-multiple': 'settled | {} | []',
		'panel-event/change-announced-stale': 'settled | {} | []',
		'panel-event/change-cancelled': 'settled | {} | []',
		'panel-event/change-announced-second':
			'proposing | {"kind":"proposing","announced":1,"proposal":{"id":0,"value":[],"reason":"trigger-press","source":"click","changes":[{"item":"b","expanded":false}]},"entries":{"b":{"panel":{"proposal":{"kind":"none"}}}}} | [{"type":"announce-value-change","proposal":0,"value":[],"reason":"trigger-press","source":"click"}]',
		'panel-event/mount-due': 'settled | {} | []',
		'panel-event/mount-due-created': 'settled | {} | []',
		'panel-event/unmount-due': 'settled | {} | []',
		'panel-event/match-found':
			'settled | {"entries":{"a":{"panel":{"announced":1,"proposal":{"kind":"pending","id":0,"expanded":true,"reason":"none","origin":"match","source":"beforematch"}}}}} | [{"type":"panel-command","item":"a","command":{"type":"announce-change","proposal":0,"expanded":true,"reason":"none","source":"beforematch"}}]',
		'panel-event/match-found-disabled':
			'settled | {"entries":{"a":{"panel":{"reveal":{"kind":"deciding","skipsMotion":false,"startingStyle":"kept"},"change":1}}}} | [{"type":"panel-command","item":"a","command":{"type":"await-delay","wait":{"kind":"reveal-decision","change":1},"delay":0}}]',
		'panel-event/content-changed':
			'settled | {} | [{"type":"panel-command","item":"b","command":{"type":"measure-natural","panel":"pb"}}]',
		'item-open-requested':
			'settled | {"entries":{"b":{"panel":{"announced":1,"proposal":{"kind":"pending","id":0,"expanded":false,"reason":"none","origin":"press","source":"code"}}}}} | [{"type":"panel-command","item":"b","command":{"type":"announce-change","proposal":0,"expanded":false,"reason":"none","source":"code"}}]',
		'item-open-requested/same': 'settled | {} | []',
		'item-open-requested/disabled': 'settled | {} | []',
		'item-open-requested/unknown': 'settled | {} | []',
		'all-open-requested': 'settled | {} | [{"type":"warn-open-all-single"}]',
		'all-open-requested/multiple':
			'proposing | {"kind":"proposing","announced":1,"proposal":{"id":0,"value":["b","a"],"reason":"none","source":"code","changes":[{"item":"a","expanded":true}]}} | [{"type":"announce-value-change","proposal":0,"value":["b","a"],"reason":"none","source":"code"}]',
		'all-open-requested/close':
			'proposing | {"kind":"proposing","announced":1,"proposal":{"id":0,"value":[],"reason":"none","source":"code","changes":[{"item":"b","expanded":false}]}} | [{"type":"announce-value-change","proposal":0,"value":[],"reason":"none","source":"code"}]',
		'all-open-requested/close-locked': 'settled | {} | []',
		'all-open-requested/disabled': 'settled | {} | []',
		'value-change-cancelled': 'settled | {} | []',
		'value-change-cancelled/stale': 'settled | {} | []',
		'value-change-announced': 'settled | {} | []',
		'value-change-announced/controlled': 'settled | {} | []',
		'value-change-announced/item-gone': 'settled | {} | []',
		'value-change-announced/stale': 'settled | {} | []',
		destroyed: 'destroyed | {"kind":"destroyed"} | []',
	},
	'settled/queued': {
		initialized: 'settled | {} | []',
		'initialized/keep-mounted-ignored':
			'settled | {"value":[],"hiddenUntilFound":true,"keepMounted":false,"entries":{"a":{"lazies":[{"lazy":"la","view":"absent"}],"panel":{"change":2,"panel":{"kind":"attached","panel":"pa","id":null,"hiddenUntilFound":true,"others":[]},"presence":{"kind":"attached","presence":"ra","keepMounted":true,"view":"queued"},"kind":"closing","extent":{"kind":"auto"},"starting":true}},"b":{"panel":{"panel":{"kind":"attached","panel":"pb","id":null,"hiddenUntilFound":true,"others":[]},"presence":{"kind":"attached","presence":"rb","keepMounted":true,"view":"created"}}}}} | [{"type":"warn-root-kept-mounted"},{"type":"panel-command","item":"a","command":{"type":"measure-panel","change":2,"purpose":"closing"}}]',
		'value-input-changed': 'settled | {} | []',
		'value-input-changed/empty':
			'settled | {"value":[],"entries":{"a":{"lazies":[{"lazy":"la","view":"absent"}],"panel":{"change":2,"kind":"closing","extent":{"kind":"auto"},"starting":true}}}} | [{"type":"panel-command","item":"a","command":{"type":"measure-panel","change":2,"purpose":"closing"}}]',
		'value-input-changed/unbound': 'settled | {} | []',
		'defaults-input-changed':
			'settled | {"hiddenUntilFound":true,"entries":{"a":{"panel":{"panel":{"kind":"attached","panel":"pa","id":null,"hiddenUntilFound":true,"others":[]},"presence":{"kind":"attached","presence":"ra","keepMounted":true,"view":"queued"}}},"b":{"panel":{"panel":{"kind":"attached","panel":"pb","id":null,"hiddenUntilFound":true,"others":[]},"presence":{"kind":"attached","presence":"rb","keepMounted":true,"view":"created"}}}}} | []',
		'defaults-input-changed/keep-mounted':
			'settled | {"keepMounted":true,"entries":{"a":{"panel":{"presence":{"kind":"attached","presence":"ra","keepMounted":true,"view":"queued"}}},"b":{"panel":{"presence":{"kind":"attached","presence":"rb","keepMounted":true,"view":"created"}}}}} | []',
		'defaults-input-changed/keep-mounted-ignored':
			'settled | {"hiddenUntilFound":true,"keepMounted":false,"entries":{"a":{"panel":{"panel":{"kind":"attached","panel":"pa","id":null,"hiddenUntilFound":true,"others":[]},"presence":{"kind":"attached","presence":"ra","keepMounted":true,"view":"queued"}}},"b":{"panel":{"panel":{"kind":"attached","panel":"pb","id":null,"hiddenUntilFound":true,"others":[]},"presence":{"kind":"attached","presence":"rb","keepMounted":true,"view":"created"}}}}} | [{"type":"warn-root-kept-mounted"}]',
		'item-attached':
			'settled | {"entries":{"order":"a,b,c","c":{"item":"c","value":"c","disabled":false,"trigger":{"kind":"unregistered"},"hiddenUntilFound":null,"keepMounted":null,"lazies":[],"panel":"closed"}}} | []',
		'item-attached/again': 'settled | {} | []',
		'item-input-changed': 'settled | {"entries":{"a":{"disabled":true}}} | []',
		'item-input-changed/value': 'settled | {"entries":{"b":{"value":"z"}}} | []',
		'item-input-changed/unknown': 'settled | {} | []',
		'item-detached': 'settled | {"entries":{"order":"a"}} | []',
		'item-detached/closed': 'settled | {"entries":{"order":"b"}} | []',
		'item-detached/unknown': 'settled | {} | []',
		'items-ordered': 'settled | {"entries":{"order":"b,a"}} | []',
		'items-ordered/same': 'settled | {} | []',
		'trigger-attached':
			'settled | {"entries":{"a":{"trigger":{"kind":"attached","trigger":"second","id":"custom","disabled":false}}}} | []',
		'trigger-input-changed':
			'settled | {"entries":{"a":{"trigger":{"kind":"attached","trigger":"ta","id":"renamed","disabled":false}}}} | []',
		'trigger-input-changed/disabled':
			'settled | {"entries":{"a":{"trigger":{"kind":"attached","trigger":"ta","id":null,"disabled":true}}}} | []',
		'trigger-input-changed/other': 'settled | {} | []',
		'trigger-detached': 'settled | {"entries":{"a":{"trigger":{"kind":"detached"}}}} | []',
		'trigger-detached/other': 'settled | {} | []',
		'trigger-key-pressed': 'settled | {} | []',
		'trigger-key-pressed/next':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tb"}]',
		'trigger-key-pressed/next-wraps':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"ta"}]',
		'trigger-key-pressed/previous':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"ta"}]',
		'trigger-key-pressed/previous-wraps':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tc"}]',
		'trigger-key-pressed/home':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"ta"}]',
		'trigger-key-pressed/end':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tc"}]',
		'trigger-key-pressed/page-up':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"ta"}]',
		'trigger-key-pressed/page-down':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tc"}]',
		'trigger-key-pressed/cross-axis': 'settled | {} | []',
		'trigger-key-pressed/horizontal':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tb"}]',
		'trigger-key-pressed/horizontal-back':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tc"}]',
		'trigger-key-pressed/horizontal-rtl':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tc"}]',
		'trigger-key-pressed/horizontal-rtl-back':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tb"}]',
		'trigger-key-pressed/horizontal-cross-axis': 'settled | {} | []',
		'trigger-key-pressed/modified': 'settled | {} | []',
		'trigger-key-pressed/cancelled': 'settled | {} | []',
		'trigger-key-pressed/skips-disabled-item':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tc"}]',
		'trigger-key-pressed/skips-disabled-trigger':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tc"}]',
		'trigger-key-pressed/skips-detached-trigger':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tc"}]',
		'trigger-key-pressed/accordion-disabled': 'settled | {} | [{"type":"prevent-key-default","source":"keydown"}]',
		'trigger-key-pressed/other-trigger': 'settled | {} | []',
		'trigger-key-pressed/unknown': 'settled | {} | []',
		'panel-attached':
			'settled | {"entries":{"a":{"panel":{"panel":{"kind":"attached","panel":"q","id":"custom","hiddenUntilFound":false,"others":[]}}}}} | []',
		'panel-attached/hidden-until-found':
			'settled | {"entries":{"a":{"hiddenUntilFound":true,"panel":{"panel":{"kind":"attached","panel":"q","id":null,"hiddenUntilFound":true,"others":[]},"presence":{"kind":"attached","presence":"ra","keepMounted":true,"view":"queued"}}}}} | []',
		'panel-attached/hidden-until-found-unmounting':
			'settled | {"entries":{"a":{"hiddenUntilFound":true,"panel":{"panel":{"kind":"attached","panel":"q","id":null,"hiddenUntilFound":true,"others":[]}}}}} | [{"type":"panel-command","item":"a","command":{"type":"warn-kept-mounted"}}]',
		'panel-attached/visible-under-root-hidden-until-found':
			'settled | {"entries":{"a":{"hiddenUntilFound":false,"panel":{"panel":{"kind":"attached","panel":"q","id":null,"hiddenUntilFound":false,"others":[]},"presence":{"kind":"attached","presence":"ra","keepMounted":false,"view":"queued"}}}}} | []',
		'panel-attached/second':
			'settled | {"entries":{"a":{"panel":{"panel":{"kind":"attached","panel":"pa","id":null,"hiddenUntilFound":false,"others":[{"panel":"q","id":null,"hiddenUntilFound":true}]}}}}} | [{"type":"panel-command","item":"a","command":{"type":"report-second-panel","attached":"pa","rejected":"q"}}]',
		'panel-attached/unknown': 'settled | {} | []',
		'panel-input-changed':
			'settled | {"entries":{"a":{"panel":{"panel":{"kind":"attached","panel":"pa","id":"renamed","hiddenUntilFound":false,"others":[]}}}}} | []',
		'panel-input-changed/hidden-until-found':
			'settled | {"entries":{"a":{"hiddenUntilFound":true,"panel":{"panel":{"kind":"attached","panel":"pa","id":null,"hiddenUntilFound":true,"others":[]},"presence":{"kind":"attached","presence":"ra","keepMounted":true,"view":"queued"}}}}} | []',
		'panel-input-changed/other': 'settled | {} | []',
		'panel-detached': 'settled | {"entries":{"a":{"panel":{"panel":{"kind":"detached"}}}}} | []',
		'panel-detached/visible-under-root-hidden-until-found':
			'settled | {"entries":{"a":{"panel":{"panel":{"kind":"detached"}}}}} | []',
		'panel-detached/other': 'settled | {} | []',
		'presence-attached':
			'settled | {"entries":{"a":{"panel":{"presence":{"kind":"attached","presence":"s","keepMounted":false,"view":"queued"}}}}} | [{"type":"panel-command","item":"a","command":{"type":"queue-mount","presence":"s"}}]',
		'presence-attached/root-hidden-until-found':
			'settled | {"entries":{"a":{"panel":{"presence":{"kind":"attached","presence":"s","keepMounted":true,"view":"queued"}}}}} | [{"type":"panel-command","item":"a","command":{"type":"queue-mount","presence":"s"}}]',
		'presence-attached/root-unmounting-panel-hidden-until-found':
			'settled | {"entries":{"a":{"panel":{"presence":{"kind":"attached","presence":"s","keepMounted":false,"view":"queued"}}}}} | [{"type":"panel-command","item":"a","command":{"type":"queue-mount","presence":"s"}}]',
		'presence-attached/keep-mounted':
			'settled | {"entries":{"a":{"keepMounted":true,"panel":{"presence":{"kind":"attached","presence":"s","keepMounted":true,"view":"queued"}}}}} | [{"type":"panel-command","item":"a","command":{"type":"queue-mount","presence":"s"}}]',
		'presence-input-changed':
			'settled | {"entries":{"a":{"keepMounted":true,"panel":{"presence":{"kind":"attached","presence":"ra","keepMounted":true,"view":"queued"}}}}} | []',
		'presence-input-changed/other': 'settled | {} | []',
		'presence-detached': 'settled | {"entries":{"a":{"panel":{"presence":{"kind":"none"}}}}} | []',
		'presence-detached/other': 'settled | {} | []',
		'lazy-attached':
			'settled | {"entries":{"a":{"lazies":[{"lazy":"la","view":"queued"},{"lazy":"m","view":"queued"}]}}} | [{"type":"queue-lazy","item":"a","lazy":"m"}]',
		'lazy-attached/open':
			'settled | {"entries":{"b":{"lazies":[{"lazy":"lb","view":"created"},{"lazy":"m","view":"absent"}]}}} | []',
		'lazy-attached/again': 'settled | {} | []',
		'lazy-attached/unknown': 'settled | {} | []',
		'lazy-due':
			'settled | {"entries":{"a":{"lazies":[{"lazy":"la","view":"created"}]}}} | [{"type":"render-lazy","lazy":"la"}]',
		'lazy-due/created': 'settled | {} | []',
		'lazy-due/other': 'settled | {} | []',
		'lazy-due/unknown': 'settled | {} | []',
		'lazy-detached': 'settled | {"entries":{"a":{"lazies":[]}}} | []',
		'lazy-detached/other': 'settled | {} | []',
		'panel-event/trigger-pressed':
			'settled | {"entries":{"a":{"panel":{"announced":1,"proposal":{"kind":"pending","id":0,"expanded":false,"reason":"trigger-press","origin":"press","source":"click"}}}}} | [{"type":"panel-command","item":"a","command":{"type":"announce-change","proposal":0,"expanded":false,"reason":"trigger-press","source":"click"}}]',
		'panel-event/trigger-pressed-open':
			'settled | {"entries":{"b":{"panel":{"announced":1,"proposal":{"kind":"pending","id":0,"expanded":true,"reason":"trigger-press","origin":"press","source":"click"}}}}} | [{"type":"panel-command","item":"b","command":{"type":"announce-change","proposal":0,"expanded":true,"reason":"trigger-press","source":"click"}}]',
		'panel-event/trigger-pressed-trigger-disabled': 'settled | {} | []',
		'panel-event/trigger-pressed-disabled': 'settled | {} | []',
		'panel-event/trigger-pressed-item-disabled': 'settled | {} | []',
		'panel-event/trigger-pressed-locked':
			'settled | {"entries":{"b":{"panel":{"announced":1,"proposal":{"kind":"pending","id":0,"expanded":true,"reason":"trigger-press","origin":"press","source":"click"}}}}} | [{"type":"panel-command","item":"b","command":{"type":"announce-change","proposal":0,"expanded":true,"reason":"trigger-press","source":"click"}}]',
		'panel-event/trigger-pressed-unknown': 'settled | {} | []',
		'panel-event/program-toggle':
			'settled | {"entries":{"b":{"panel":{"announced":1,"proposal":{"kind":"pending","id":0,"expanded":true,"reason":"none","origin":"press","source":"code"}}}}} | [{"type":"panel-command","item":"b","command":{"type":"announce-change","proposal":0,"expanded":true,"reason":"none","source":"code"}}]',
		'panel-event/trigger-toggle':
			'settled | {"entries":{"b":{"panel":{"announced":1,"proposal":{"kind":"pending","id":0,"expanded":true,"reason":"none","origin":"press","source":"code"}}}}} | [{"type":"panel-command","item":"b","command":{"type":"announce-change","proposal":0,"expanded":true,"reason":"none","source":"code"}}]',
		'panel-event/trigger-toggle-trigger-disabled': 'settled | {} | []',
		'panel-event/change-announced-already-open': 'settled | {} | []',
		'panel-event/change-announced-single-holding-two':
			'proposing | {"kind":"proposing","announced":1,"proposal":{"id":0,"value":[],"reason":"trigger-press","source":"click","changes":[{"item":"b","expanded":false}]},"entries":{"b":{"panel":{"proposal":{"kind":"none"}}}}} | [{"type":"announce-value-change","proposal":0,"value":[],"reason":"trigger-press","source":"click"}]',
		'panel-event/change-announced': 'settled | {} | []',
		'panel-event/change-announced-multiple': 'settled | {} | []',
		'panel-event/change-announced-stale': 'settled | {} | []',
		'panel-event/change-cancelled': 'settled | {} | []',
		'panel-event/change-announced-second':
			'proposing | {"kind":"proposing","announced":1,"proposal":{"id":0,"value":["b"],"reason":"trigger-press","source":"click","changes":[{"item":"b","expanded":true}]},"entries":{"b":{"panel":{"proposal":{"kind":"none"}}}}} | [{"type":"announce-value-change","proposal":0,"value":["b"],"reason":"trigger-press","source":"click"}]',
		'panel-event/mount-due':
			'settled | {"entries":{"a":{"panel":{"presence":{"kind":"attached","presence":"ra","keepMounted":false,"view":"created"}}}}} | [{"type":"panel-command","item":"a","command":{"type":"mount-panel","presence":"ra"}}]',
		'panel-event/mount-due-created': 'settled | {} | []',
		'panel-event/unmount-due': 'settled | {} | []',
		'panel-event/match-found': 'settled | {} | []',
		'panel-event/match-found-disabled': 'settled | {} | []',
		'panel-event/content-changed': 'settled | {} | []',
		'item-open-requested': 'settled | {} | []',
		'item-open-requested/same':
			'settled | {"entries":{"b":{"panel":{"announced":1,"proposal":{"kind":"pending","id":0,"expanded":true,"reason":"none","origin":"press","source":"code"}}}}} | [{"type":"panel-command","item":"b","command":{"type":"announce-change","proposal":0,"expanded":true,"reason":"none","source":"code"}}]',
		'item-open-requested/disabled': 'settled | {} | []',
		'item-open-requested/unknown': 'settled | {} | []',
		'all-open-requested': 'settled | {} | [{"type":"warn-open-all-single"}]',
		'all-open-requested/multiple':
			'proposing | {"kind":"proposing","announced":1,"proposal":{"id":0,"value":["a","b"],"reason":"none","source":"code","changes":[{"item":"b","expanded":true}]}} | [{"type":"announce-value-change","proposal":0,"value":["a","b"],"reason":"none","source":"code"}]',
		'all-open-requested/close':
			'proposing | {"kind":"proposing","announced":1,"proposal":{"id":0,"value":[],"reason":"none","source":"code","changes":[{"item":"a","expanded":false}]}} | [{"type":"announce-value-change","proposal":0,"value":[],"reason":"none","source":"code"}]',
		'all-open-requested/close-locked': 'settled | {} | []',
		'all-open-requested/disabled': 'settled | {} | []',
		'value-change-cancelled': 'settled | {} | []',
		'value-change-cancelled/stale': 'settled | {} | []',
		'value-change-announced': 'settled | {} | []',
		'value-change-announced/controlled': 'settled | {} | []',
		'value-change-announced/item-gone': 'settled | {} | []',
		'value-change-announced/stale': 'settled | {} | []',
		destroyed: 'destroyed | {"kind":"destroyed"} | []',
	},
	'settled/removing': {
		initialized:
			'settled | {"value":["a"],"entries":{"a":{"lazies":[{"lazy":"la","view":"queued"}],"panel":{"presence":{"kind":"attached","presence":"ra","keepMounted":false,"view":"created"},"kind":"open","mountAnimation":"suppressed","held":[]}},"b":{"panel":{"change":1,"kind":"closing","extent":{"kind":"auto"},"starting":false}}}} | [{"type":"queue-lazy","item":"a","lazy":"la"},{"type":"panel-command","item":"a","command":{"type":"suppress-animation","panel":"pa"}},{"type":"panel-command","item":"b","command":{"type":"measure-panel","change":1,"purpose":"closing"}}]',
		'initialized/keep-mounted-ignored':
			'settled | {"value":[],"hiddenUntilFound":true,"keepMounted":false,"entries":{"a":{"panel":{"panel":{"kind":"attached","panel":"pa","id":null,"hiddenUntilFound":true,"others":[]},"presence":{"kind":"attached","presence":"ra","keepMounted":true,"view":"created"}}},"b":{"panel":{"change":1,"panel":{"kind":"attached","panel":"pb","id":null,"hiddenUntilFound":true,"others":[]},"presence":{"kind":"attached","presence":"rb","keepMounted":true,"view":"created"},"kind":"closing","extent":{"kind":"auto"},"starting":false}}}} | [{"type":"warn-root-kept-mounted"},{"type":"panel-command","item":"b","command":{"type":"measure-panel","change":1,"purpose":"closing"}}]',
		'value-input-changed':
			'settled | {"value":["a"],"entries":{"a":{"lazies":[{"lazy":"la","view":"queued"}],"panel":{"change":1,"presence":{"kind":"attached","presence":"ra","keepMounted":false,"view":"created"},"kind":"opening","instant":false}},"b":{"panel":{"change":1,"kind":"closing","extent":{"kind":"auto"},"starting":false}}}} | [{"type":"queue-lazy","item":"a","lazy":"la"},{"type":"panel-command","item":"a","command":{"type":"measure-panel","change":1,"purpose":"opening"}},{"type":"panel-command","item":"b","command":{"type":"measure-panel","change":1,"purpose":"closing"}}]',
		'value-input-changed/empty':
			'settled | {"value":[],"entries":{"b":{"panel":{"change":1,"kind":"closing","extent":{"kind":"auto"},"starting":false}}}} | [{"type":"panel-command","item":"b","command":{"type":"measure-panel","change":1,"purpose":"closing"}}]',
		'value-input-changed/unbound': 'settled | {} | []',
		'defaults-input-changed':
			'settled | {"hiddenUntilFound":true,"entries":{"a":{"panel":{"panel":{"kind":"attached","panel":"pa","id":null,"hiddenUntilFound":true,"others":[]},"presence":{"kind":"attached","presence":"ra","keepMounted":true,"view":"created"}}},"b":{"panel":{"panel":{"kind":"attached","panel":"pb","id":null,"hiddenUntilFound":true,"others":[]},"presence":{"kind":"attached","presence":"rb","keepMounted":true,"view":"created"}}}}} | []',
		'defaults-input-changed/keep-mounted':
			'settled | {"keepMounted":true,"entries":{"a":{"panel":{"presence":{"kind":"attached","presence":"ra","keepMounted":true,"view":"created"}}},"b":{"panel":{"presence":{"kind":"attached","presence":"rb","keepMounted":true,"view":"created"}}}}} | []',
		'defaults-input-changed/keep-mounted-ignored':
			'settled | {"hiddenUntilFound":true,"keepMounted":false,"entries":{"a":{"panel":{"panel":{"kind":"attached","panel":"pa","id":null,"hiddenUntilFound":true,"others":[]},"presence":{"kind":"attached","presence":"ra","keepMounted":true,"view":"created"}}},"b":{"panel":{"panel":{"kind":"attached","panel":"pb","id":null,"hiddenUntilFound":true,"others":[]},"presence":{"kind":"attached","presence":"rb","keepMounted":true,"view":"created"}}}}} | [{"type":"warn-root-kept-mounted"}]',
		'item-attached':
			'settled | {"entries":{"order":"a,b,c","c":{"item":"c","value":"c","disabled":false,"trigger":{"kind":"unregistered"},"hiddenUntilFound":null,"keepMounted":null,"lazies":[],"panel":"closed"}}} | []',
		'item-attached/again': 'settled | {} | []',
		'item-input-changed': 'settled | {"entries":{"a":{"disabled":true}}} | []',
		'item-input-changed/value':
			'settled | {"entries":{"b":{"value":"z","panel":{"change":1,"kind":"closing","extent":{"kind":"auto"},"starting":false}}}} | [{"type":"panel-command","item":"b","command":{"type":"measure-panel","change":1,"purpose":"closing"}}]',
		'item-input-changed/unknown': 'settled | {} | []',
		'item-detached': 'settled | {"entries":{"order":"a"}} | []',
		'item-detached/closed': 'settled | {"entries":{"order":"b"}} | []',
		'item-detached/unknown': 'settled | {} | []',
		'items-ordered': 'settled | {"entries":{"order":"b,a"}} | []',
		'items-ordered/same': 'settled | {} | []',
		'trigger-attached':
			'settled | {"entries":{"a":{"trigger":{"kind":"attached","trigger":"second","id":"custom","disabled":false}}}} | []',
		'trigger-input-changed':
			'settled | {"entries":{"a":{"trigger":{"kind":"attached","trigger":"ta","id":"renamed","disabled":false}}}} | []',
		'trigger-input-changed/disabled':
			'settled | {"entries":{"a":{"trigger":{"kind":"attached","trigger":"ta","id":null,"disabled":true}}}} | []',
		'trigger-input-changed/other': 'settled | {} | []',
		'trigger-detached': 'settled | {"entries":{"a":{"trigger":{"kind":"detached"}}}} | []',
		'trigger-detached/other': 'settled | {} | []',
		'trigger-key-pressed': 'settled | {} | []',
		'trigger-key-pressed/next':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tb"}]',
		'trigger-key-pressed/next-wraps':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"ta"}]',
		'trigger-key-pressed/previous':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"ta"}]',
		'trigger-key-pressed/previous-wraps':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tc"}]',
		'trigger-key-pressed/home':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"ta"}]',
		'trigger-key-pressed/end':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tc"}]',
		'trigger-key-pressed/page-up':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"ta"}]',
		'trigger-key-pressed/page-down':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tc"}]',
		'trigger-key-pressed/cross-axis': 'settled | {} | []',
		'trigger-key-pressed/horizontal':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tb"}]',
		'trigger-key-pressed/horizontal-back':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tc"}]',
		'trigger-key-pressed/horizontal-rtl':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tc"}]',
		'trigger-key-pressed/horizontal-rtl-back':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tb"}]',
		'trigger-key-pressed/horizontal-cross-axis': 'settled | {} | []',
		'trigger-key-pressed/modified': 'settled | {} | []',
		'trigger-key-pressed/cancelled': 'settled | {} | []',
		'trigger-key-pressed/skips-disabled-item':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tc"}]',
		'trigger-key-pressed/skips-disabled-trigger':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tc"}]',
		'trigger-key-pressed/skips-detached-trigger':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tc"}]',
		'trigger-key-pressed/accordion-disabled': 'settled | {} | [{"type":"prevent-key-default","source":"keydown"}]',
		'trigger-key-pressed/other-trigger': 'settled | {} | []',
		'trigger-key-pressed/unknown': 'settled | {} | []',
		'panel-attached':
			'settled | {"entries":{"a":{"panel":{"panel":{"kind":"attached","panel":"q","id":"custom","hiddenUntilFound":false,"others":[]}}}}} | []',
		'panel-attached/hidden-until-found':
			'settled | {"entries":{"a":{"hiddenUntilFound":true,"panel":{"panel":{"kind":"attached","panel":"q","id":null,"hiddenUntilFound":true,"others":[]},"presence":{"kind":"attached","presence":"ra","keepMounted":true,"view":"created"}}}}} | []',
		'panel-attached/hidden-until-found-unmounting':
			'settled | {"entries":{"a":{"hiddenUntilFound":true,"panel":{"panel":{"kind":"attached","panel":"q","id":null,"hiddenUntilFound":true,"others":[]},"presence":{"kind":"attached","presence":"ra","keepMounted":false,"view":"created"}}}}} | [{"type":"panel-command","item":"a","command":{"type":"warn-kept-mounted"}}]',
		'panel-attached/visible-under-root-hidden-until-found':
			'settled | {"entries":{"a":{"hiddenUntilFound":false,"panel":{"panel":{"kind":"attached","panel":"q","id":null,"hiddenUntilFound":false,"others":[]},"presence":{"kind":"attached","presence":"ra","keepMounted":false,"view":"removing"}}}}} | [{"type":"panel-command","item":"a","command":{"type":"queue-unmount","presence":"ra"}}]',
		'panel-attached/second':
			'settled | {"entries":{"a":{"panel":{"panel":{"kind":"attached","panel":"pa","id":null,"hiddenUntilFound":false,"others":[{"panel":"q","id":null,"hiddenUntilFound":true}]}}}}} | [{"type":"panel-command","item":"a","command":{"type":"report-second-panel","attached":"pa","rejected":"q"}}]',
		'panel-attached/unknown': 'settled | {} | []',
		'panel-input-changed':
			'settled | {"entries":{"a":{"panel":{"panel":{"kind":"attached","panel":"pa","id":"renamed","hiddenUntilFound":false,"others":[]}}}}} | []',
		'panel-input-changed/hidden-until-found':
			'settled | {"entries":{"a":{"hiddenUntilFound":true,"panel":{"panel":{"kind":"attached","panel":"pa","id":null,"hiddenUntilFound":true,"others":[]},"presence":{"kind":"attached","presence":"ra","keepMounted":true,"view":"created"}}}}} | []',
		'panel-input-changed/other': 'settled | {} | []',
		'panel-detached': 'settled | {"entries":{"a":{"panel":{"panel":{"kind":"detached"}}}}} | []',
		'panel-detached/visible-under-root-hidden-until-found':
			'settled | {"entries":{"a":{"panel":{"panel":{"kind":"detached"}}}}} | []',
		'panel-detached/other': 'settled | {} | []',
		'presence-attached':
			'settled | {"entries":{"a":{"panel":{"presence":{"kind":"attached","presence":"s","keepMounted":false,"view":"absent"}}}}} | []',
		'presence-attached/root-hidden-until-found':
			'settled | {"entries":{"a":{"panel":{"presence":{"kind":"attached","presence":"s","keepMounted":true,"view":"queued"}}}}} | [{"type":"panel-command","item":"a","command":{"type":"queue-mount","presence":"s"}}]',
		'presence-attached/root-unmounting-panel-hidden-until-found':
			'settled | {"entries":{"a":{"panel":{"presence":{"kind":"attached","presence":"s","keepMounted":false,"view":"queued"}}}}} | [{"type":"panel-command","item":"a","command":{"type":"queue-mount","presence":"s"}}]',
		'presence-attached/keep-mounted':
			'settled | {"entries":{"a":{"keepMounted":true,"panel":{"presence":{"kind":"attached","presence":"s","keepMounted":true,"view":"queued"}}}}} | [{"type":"panel-command","item":"a","command":{"type":"queue-mount","presence":"s"}}]',
		'presence-input-changed':
			'settled | {"entries":{"a":{"keepMounted":true,"panel":{"presence":{"kind":"attached","presence":"ra","keepMounted":true,"view":"created"}}}}} | []',
		'presence-input-changed/other': 'settled | {} | []',
		'presence-detached': 'settled | {"entries":{"a":{"panel":{"presence":{"kind":"none"}}}}} | []',
		'presence-detached/other': 'settled | {} | []',
		'lazy-attached':
			'settled | {"entries":{"a":{"lazies":[{"lazy":"la","view":"absent"},{"lazy":"m","view":"absent"}]}}} | []',
		'lazy-attached/open':
			'settled | {"entries":{"b":{"lazies":[{"lazy":"lb","view":"created"},{"lazy":"m","view":"queued"}]}}} | [{"type":"queue-lazy","item":"b","lazy":"m"}]',
		'lazy-attached/again': 'settled | {} | []',
		'lazy-attached/unknown': 'settled | {} | []',
		'lazy-due': 'settled | {} | []',
		'lazy-due/created': 'settled | {} | []',
		'lazy-due/other': 'settled | {} | []',
		'lazy-due/unknown': 'settled | {} | []',
		'lazy-detached': 'settled | {"entries":{"a":{"lazies":[]}}} | []',
		'lazy-detached/other': 'settled | {} | []',
		'panel-event/trigger-pressed':
			'settled | {"entries":{"a":{"panel":{"announced":1,"proposal":{"kind":"pending","id":0,"expanded":true,"reason":"trigger-press","origin":"press","source":"click"}}}}} | [{"type":"panel-command","item":"a","command":{"type":"announce-change","proposal":0,"expanded":true,"reason":"trigger-press","source":"click"}}]',
		'panel-event/trigger-pressed-open':
			'settled | {"entries":{"b":{"panel":{"announced":1,"proposal":{"kind":"pending","id":0,"expanded":false,"reason":"trigger-press","origin":"press","source":"click"}}}}} | [{"type":"panel-command","item":"b","command":{"type":"announce-change","proposal":0,"expanded":false,"reason":"trigger-press","source":"click"}}]',
		'panel-event/trigger-pressed-trigger-disabled': 'settled | {} | []',
		'panel-event/trigger-pressed-disabled': 'settled | {} | []',
		'panel-event/trigger-pressed-item-disabled': 'settled | {} | []',
		'panel-event/trigger-pressed-locked': 'settled | {} | []',
		'panel-event/trigger-pressed-unknown': 'settled | {} | []',
		'panel-event/program-toggle':
			'settled | {"entries":{"b":{"panel":{"announced":1,"proposal":{"kind":"pending","id":0,"expanded":false,"reason":"none","origin":"press","source":"code"}}}}} | [{"type":"panel-command","item":"b","command":{"type":"announce-change","proposal":0,"expanded":false,"reason":"none","source":"code"}}]',
		'panel-event/trigger-toggle':
			'settled | {"entries":{"b":{"panel":{"announced":1,"proposal":{"kind":"pending","id":0,"expanded":false,"reason":"none","origin":"press","source":"code"}}}}} | [{"type":"panel-command","item":"b","command":{"type":"announce-change","proposal":0,"expanded":false,"reason":"none","source":"code"}}]',
		'panel-event/trigger-toggle-trigger-disabled': 'settled | {} | []',
		'panel-event/change-announced-already-open': 'settled | {} | []',
		'panel-event/change-announced-single-holding-two':
			'proposing | {"kind":"proposing","announced":1,"proposal":{"id":0,"value":[],"reason":"trigger-press","source":"click","changes":[{"item":"b","expanded":false}]},"entries":{"b":{"panel":{"proposal":{"kind":"none"}}}}} | [{"type":"announce-value-change","proposal":0,"value":[],"reason":"trigger-press","source":"click"}]',
		'panel-event/change-announced': 'settled | {} | []',
		'panel-event/change-announced-multiple': 'settled | {} | []',
		'panel-event/change-announced-stale': 'settled | {} | []',
		'panel-event/change-cancelled': 'settled | {} | []',
		'panel-event/change-announced-second':
			'proposing | {"kind":"proposing","announced":1,"proposal":{"id":0,"value":[],"reason":"trigger-press","source":"click","changes":[{"item":"b","expanded":false}]},"entries":{"b":{"panel":{"proposal":{"kind":"none"}}}}} | [{"type":"announce-value-change","proposal":0,"value":[],"reason":"trigger-press","source":"click"}]',
		'panel-event/mount-due': 'settled | {} | []',
		'panel-event/mount-due-created': 'settled | {} | []',
		'panel-event/unmount-due':
			'settled | {"entries":{"a":{"panel":{"presence":{"kind":"attached","presence":"ra","keepMounted":false,"view":"absent"}}}}} | [{"type":"panel-command","item":"a","command":{"type":"unmount-panel","presence":"ra"}}]',
		'panel-event/match-found':
			'settled | {"entries":{"a":{"panel":{"announced":1,"proposal":{"kind":"pending","id":0,"expanded":true,"reason":"none","origin":"match","source":"beforematch"}}}}} | [{"type":"panel-command","item":"a","command":{"type":"announce-change","proposal":0,"expanded":true,"reason":"none","source":"beforematch"}}]',
		'panel-event/match-found-disabled':
			'settled | {"entries":{"a":{"panel":{"reveal":{"kind":"deciding","skipsMotion":false,"startingStyle":"kept"},"change":1}}}} | [{"type":"panel-command","item":"a","command":{"type":"await-delay","wait":{"kind":"reveal-decision","change":1},"delay":0}}]',
		'panel-event/content-changed':
			'settled | {} | [{"type":"panel-command","item":"b","command":{"type":"measure-natural","panel":"pb"}}]',
		'item-open-requested':
			'settled | {"entries":{"b":{"panel":{"announced":1,"proposal":{"kind":"pending","id":0,"expanded":false,"reason":"none","origin":"press","source":"code"}}}}} | [{"type":"panel-command","item":"b","command":{"type":"announce-change","proposal":0,"expanded":false,"reason":"none","source":"code"}}]',
		'item-open-requested/same': 'settled | {} | []',
		'item-open-requested/disabled': 'settled | {} | []',
		'item-open-requested/unknown': 'settled | {} | []',
		'all-open-requested': 'settled | {} | [{"type":"warn-open-all-single"}]',
		'all-open-requested/multiple':
			'proposing | {"kind":"proposing","announced":1,"proposal":{"id":0,"value":["b","a"],"reason":"none","source":"code","changes":[{"item":"a","expanded":true}]}} | [{"type":"announce-value-change","proposal":0,"value":["b","a"],"reason":"none","source":"code"}]',
		'all-open-requested/close':
			'proposing | {"kind":"proposing","announced":1,"proposal":{"id":0,"value":[],"reason":"none","source":"code","changes":[{"item":"b","expanded":false}]}} | [{"type":"announce-value-change","proposal":0,"value":[],"reason":"none","source":"code"}]',
		'all-open-requested/close-locked': 'settled | {} | []',
		'all-open-requested/disabled': 'settled | {} | []',
		'value-change-cancelled': 'settled | {} | []',
		'value-change-cancelled/stale': 'settled | {} | []',
		'value-change-announced': 'settled | {} | []',
		'value-change-announced/controlled': 'settled | {} | []',
		'value-change-announced/item-gone': 'settled | {} | []',
		'value-change-announced/stale': 'settled | {} | []',
		destroyed: 'destroyed | {"kind":"destroyed"} | []',
	},
	'settled/asking': {
		initialized:
			'settled | {"value":["a"],"entries":{"a":{"lazies":[{"lazy":"la","view":"queued"}],"panel":{"presence":{"kind":"attached","presence":"ra","keepMounted":false,"view":"queued"},"kind":"open","mountAnimation":"suppressed","held":[]}},"b":{"panel":{"change":1,"kind":"closing","extent":{"kind":"auto"},"starting":false}}}} | [{"type":"panel-command","item":"a","command":{"type":"queue-mount","presence":"ra"}},{"type":"queue-lazy","item":"a","lazy":"la"},{"type":"panel-command","item":"a","command":{"type":"suppress-animation","panel":"pa"}},{"type":"panel-command","item":"b","command":{"type":"measure-panel","change":1,"purpose":"closing"}}]',
		'initialized/keep-mounted-ignored':
			'settled | {"value":[],"hiddenUntilFound":true,"keepMounted":false,"entries":{"a":{"panel":{"panel":{"kind":"attached","panel":"pa","id":null,"hiddenUntilFound":true,"others":[]},"presence":{"kind":"attached","presence":"ra","keepMounted":true,"view":"queued"}}},"b":{"panel":{"change":1,"panel":{"kind":"attached","panel":"pb","id":null,"hiddenUntilFound":true,"others":[]},"presence":{"kind":"attached","presence":"rb","keepMounted":true,"view":"created"},"kind":"closing","extent":{"kind":"auto"},"starting":false}}}} | [{"type":"panel-command","item":"a","command":{"type":"queue-mount","presence":"ra"}},{"type":"warn-root-kept-mounted"},{"type":"panel-command","item":"b","command":{"type":"measure-panel","change":1,"purpose":"closing"}}]',
		'value-input-changed':
			'settled | {"value":["a"],"entries":{"a":{"lazies":[{"lazy":"la","view":"queued"}],"panel":{"change":1,"presence":{"kind":"attached","presence":"ra","keepMounted":false,"view":"queued"},"kind":"opening","instant":false}},"b":{"panel":{"change":1,"kind":"closing","extent":{"kind":"auto"},"starting":false}}}} | [{"type":"panel-command","item":"a","command":{"type":"queue-mount","presence":"ra"}},{"type":"queue-lazy","item":"a","lazy":"la"},{"type":"panel-command","item":"a","command":{"type":"measure-panel","change":1,"purpose":"opening"}},{"type":"panel-command","item":"b","command":{"type":"measure-panel","change":1,"purpose":"closing"}}]',
		'value-input-changed/empty':
			'settled | {"value":[],"entries":{"b":{"panel":{"change":1,"kind":"closing","extent":{"kind":"auto"},"starting":false}}}} | [{"type":"panel-command","item":"b","command":{"type":"measure-panel","change":1,"purpose":"closing"}}]',
		'value-input-changed/unbound': 'settled | {} | []',
		'defaults-input-changed':
			'settled | {"hiddenUntilFound":true,"entries":{"a":{"panel":{"panel":{"kind":"attached","panel":"pa","id":null,"hiddenUntilFound":true,"others":[]},"presence":{"kind":"attached","presence":"ra","keepMounted":true,"view":"queued"}}},"b":{"panel":{"panel":{"kind":"attached","panel":"pb","id":null,"hiddenUntilFound":true,"others":[]},"presence":{"kind":"attached","presence":"rb","keepMounted":true,"view":"created"}}}}} | [{"type":"panel-command","item":"a","command":{"type":"queue-mount","presence":"ra"}}]',
		'defaults-input-changed/keep-mounted':
			'settled | {"keepMounted":true,"entries":{"a":{"panel":{"presence":{"kind":"attached","presence":"ra","keepMounted":true,"view":"queued"}}},"b":{"panel":{"presence":{"kind":"attached","presence":"rb","keepMounted":true,"view":"created"}}}}} | [{"type":"panel-command","item":"a","command":{"type":"queue-mount","presence":"ra"}}]',
		'defaults-input-changed/keep-mounted-ignored':
			'settled | {"hiddenUntilFound":true,"keepMounted":false,"entries":{"a":{"panel":{"panel":{"kind":"attached","panel":"pa","id":null,"hiddenUntilFound":true,"others":[]},"presence":{"kind":"attached","presence":"ra","keepMounted":true,"view":"queued"}}},"b":{"panel":{"panel":{"kind":"attached","panel":"pb","id":null,"hiddenUntilFound":true,"others":[]},"presence":{"kind":"attached","presence":"rb","keepMounted":true,"view":"created"}}}}} | [{"type":"panel-command","item":"a","command":{"type":"queue-mount","presence":"ra"}},{"type":"warn-root-kept-mounted"}]',
		'item-attached':
			'settled | {"entries":{"order":"a,b,c","c":{"item":"c","value":"c","disabled":false,"trigger":{"kind":"unregistered"},"hiddenUntilFound":null,"keepMounted":null,"lazies":[],"panel":"closed"}}} | []',
		'item-attached/again': 'settled | {} | []',
		'item-input-changed': 'settled | {"entries":{"a":{"disabled":true}}} | []',
		'item-input-changed/value':
			'settled | {"entries":{"b":{"value":"z","panel":{"change":1,"kind":"closing","extent":{"kind":"auto"},"starting":false}}}} | [{"type":"panel-command","item":"b","command":{"type":"measure-panel","change":1,"purpose":"closing"}}]',
		'item-input-changed/unknown': 'settled | {} | []',
		'item-detached': 'settled | {"entries":{"order":"a"}} | []',
		'item-detached/closed': 'settled | {"entries":{"order":"b"}} | []',
		'item-detached/unknown': 'settled | {} | []',
		'items-ordered': 'settled | {"entries":{"order":"b,a"}} | []',
		'items-ordered/same': 'settled | {} | []',
		'trigger-attached':
			'settled | {"entries":{"a":{"trigger":{"kind":"attached","trigger":"second","id":"custom","disabled":false}}}} | []',
		'trigger-input-changed':
			'settled | {"entries":{"a":{"trigger":{"kind":"attached","trigger":"ta","id":"renamed","disabled":false}}}} | []',
		'trigger-input-changed/disabled':
			'settled | {"entries":{"a":{"trigger":{"kind":"attached","trigger":"ta","id":null,"disabled":true}}}} | []',
		'trigger-input-changed/other': 'settled | {} | []',
		'trigger-detached': 'settled | {"entries":{"a":{"trigger":{"kind":"detached"}}}} | []',
		'trigger-detached/other': 'settled | {} | []',
		'trigger-key-pressed': 'settled | {} | []',
		'trigger-key-pressed/next':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tb"}]',
		'trigger-key-pressed/next-wraps':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"ta"}]',
		'trigger-key-pressed/previous':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"ta"}]',
		'trigger-key-pressed/previous-wraps':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tc"}]',
		'trigger-key-pressed/home':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"ta"}]',
		'trigger-key-pressed/end':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tc"}]',
		'trigger-key-pressed/page-up':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"ta"}]',
		'trigger-key-pressed/page-down':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tc"}]',
		'trigger-key-pressed/cross-axis': 'settled | {} | []',
		'trigger-key-pressed/horizontal':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tb"}]',
		'trigger-key-pressed/horizontal-back':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tc"}]',
		'trigger-key-pressed/horizontal-rtl':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tc"}]',
		'trigger-key-pressed/horizontal-rtl-back':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tb"}]',
		'trigger-key-pressed/horizontal-cross-axis': 'settled | {} | []',
		'trigger-key-pressed/modified': 'settled | {} | []',
		'trigger-key-pressed/cancelled': 'settled | {} | []',
		'trigger-key-pressed/skips-disabled-item':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tc"}]',
		'trigger-key-pressed/skips-disabled-trigger':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tc"}]',
		'trigger-key-pressed/skips-detached-trigger':
			'settled | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tc"}]',
		'trigger-key-pressed/accordion-disabled': 'settled | {} | [{"type":"prevent-key-default","source":"keydown"}]',
		'trigger-key-pressed/other-trigger': 'settled | {} | []',
		'trigger-key-pressed/unknown': 'settled | {} | []',
		'panel-attached':
			'settled | {"entries":{"a":{"panel":{"panel":{"kind":"attached","panel":"q","id":"custom","hiddenUntilFound":false,"others":[]}}}}} | []',
		'panel-attached/hidden-until-found':
			'settled | {"entries":{"a":{"hiddenUntilFound":true,"panel":{"panel":{"kind":"attached","panel":"q","id":null,"hiddenUntilFound":true,"others":[]},"presence":{"kind":"attached","presence":"ra","keepMounted":true,"view":"queued"}}}}} | [{"type":"panel-command","item":"a","command":{"type":"queue-mount","presence":"ra"}}]',
		'panel-attached/hidden-until-found-unmounting':
			'settled | {"entries":{"a":{"hiddenUntilFound":true,"panel":{"panel":{"kind":"attached","panel":"q","id":null,"hiddenUntilFound":true,"others":[]},"presence":{"kind":"attached","presence":"ra","keepMounted":false,"view":"queued"}}}}} | [{"type":"panel-command","item":"a","command":{"type":"queue-mount","presence":"ra"}},{"type":"panel-command","item":"a","command":{"type":"warn-kept-mounted"}}]',
		'panel-attached/visible-under-root-hidden-until-found':
			'settled | {"entries":{"a":{"hiddenUntilFound":false,"panel":{"panel":{"kind":"attached","panel":"q","id":null,"hiddenUntilFound":false,"others":[]},"presence":{"kind":"attached","presence":"ra","keepMounted":false,"view":"removing"}}}}} | [{"type":"panel-command","item":"a","command":{"type":"queue-unmount","presence":"ra"}}]',
		'panel-attached/second':
			'settled | {"entries":{"a":{"panel":{"panel":{"kind":"attached","panel":"pa","id":null,"hiddenUntilFound":false,"others":[{"panel":"q","id":null,"hiddenUntilFound":true}]}}}}} | [{"type":"panel-command","item":"a","command":{"type":"report-second-panel","attached":"pa","rejected":"q"}}]',
		'panel-attached/unknown': 'settled | {} | []',
		'panel-input-changed':
			'settled | {"entries":{"a":{"panel":{"panel":{"kind":"attached","panel":"pa","id":"renamed","hiddenUntilFound":false,"others":[]}}}}} | []',
		'panel-input-changed/hidden-until-found':
			'settled | {"entries":{"a":{"hiddenUntilFound":true,"panel":{"panel":{"kind":"attached","panel":"pa","id":null,"hiddenUntilFound":true,"others":[]},"presence":{"kind":"attached","presence":"ra","keepMounted":true,"view":"queued"}}}}} | [{"type":"panel-command","item":"a","command":{"type":"queue-mount","presence":"ra"}}]',
		'panel-input-changed/other': 'settled | {} | []',
		'panel-detached': 'settled | {"entries":{"a":{"panel":{"panel":{"kind":"detached"}}}}} | []',
		'panel-detached/visible-under-root-hidden-until-found':
			'settled | {"entries":{"a":{"panel":{"panel":{"kind":"detached"}}}}} | []',
		'panel-detached/other': 'settled | {} | []',
		'presence-attached':
			'settled | {"entries":{"a":{"panel":{"presence":{"kind":"attached","presence":"s","keepMounted":false,"view":"absent"}}}}} | []',
		'presence-attached/root-hidden-until-found':
			'settled | {"entries":{"a":{"panel":{"presence":{"kind":"attached","presence":"s","keepMounted":true,"view":"queued"}}}}} | [{"type":"panel-command","item":"a","command":{"type":"queue-mount","presence":"s"}}]',
		'presence-attached/root-unmounting-panel-hidden-until-found':
			'settled | {"entries":{"a":{"panel":{"presence":{"kind":"attached","presence":"s","keepMounted":false,"view":"queued"}}}}} | [{"type":"panel-command","item":"a","command":{"type":"queue-mount","presence":"s"}}]',
		'presence-attached/keep-mounted':
			'settled | {"entries":{"a":{"keepMounted":true,"panel":{"presence":{"kind":"attached","presence":"s","keepMounted":true,"view":"queued"}}}}} | [{"type":"panel-command","item":"a","command":{"type":"queue-mount","presence":"s"}}]',
		'presence-input-changed':
			'settled | {"entries":{"a":{"keepMounted":true,"panel":{"presence":{"kind":"attached","presence":"ra","keepMounted":true,"view":"queued"}}}}} | [{"type":"panel-command","item":"a","command":{"type":"queue-mount","presence":"ra"}}]',
		'presence-input-changed/other': 'settled | {} | []',
		'presence-detached': 'settled | {"entries":{"a":{"panel":{"presence":{"kind":"none"}}}}} | []',
		'presence-detached/other': 'settled | {} | []',
		'lazy-attached':
			'settled | {"entries":{"a":{"lazies":[{"lazy":"la","view":"absent"},{"lazy":"m","view":"absent"}]}}} | []',
		'lazy-attached/open':
			'settled | {"entries":{"b":{"lazies":[{"lazy":"lb","view":"created"},{"lazy":"m","view":"queued"}]}}} | [{"type":"queue-lazy","item":"b","lazy":"m"}]',
		'lazy-attached/again': 'settled | {} | []',
		'lazy-attached/unknown': 'settled | {} | []',
		'lazy-due': 'settled | {} | []',
		'lazy-due/created': 'settled | {} | []',
		'lazy-due/other': 'settled | {} | []',
		'lazy-due/unknown': 'settled | {} | []',
		'lazy-detached': 'settled | {"entries":{"a":{"lazies":[]}}} | []',
		'lazy-detached/other': 'settled | {} | []',
		'panel-event/trigger-pressed': 'settled | {} | []',
		'panel-event/trigger-pressed-open':
			'settled | {"entries":{"b":{"panel":{"announced":1,"proposal":{"kind":"pending","id":0,"expanded":false,"reason":"trigger-press","origin":"press","source":"click"}}}}} | [{"type":"panel-command","item":"b","command":{"type":"announce-change","proposal":0,"expanded":false,"reason":"trigger-press","source":"click"}}]',
		'panel-event/trigger-pressed-trigger-disabled': 'settled | {} | []',
		'panel-event/trigger-pressed-disabled': 'settled | {} | []',
		'panel-event/trigger-pressed-item-disabled': 'settled | {} | []',
		'panel-event/trigger-pressed-locked': 'settled | {} | []',
		'panel-event/trigger-pressed-unknown': 'settled | {} | []',
		'panel-event/program-toggle':
			'settled | {"entries":{"b":{"panel":{"announced":1,"proposal":{"kind":"pending","id":0,"expanded":false,"reason":"none","origin":"press","source":"code"}}}}} | [{"type":"panel-command","item":"b","command":{"type":"announce-change","proposal":0,"expanded":false,"reason":"none","source":"code"}}]',
		'panel-event/trigger-toggle':
			'settled | {"entries":{"b":{"panel":{"announced":1,"proposal":{"kind":"pending","id":0,"expanded":false,"reason":"none","origin":"press","source":"code"}}}}} | [{"type":"panel-command","item":"b","command":{"type":"announce-change","proposal":0,"expanded":false,"reason":"none","source":"code"}}]',
		'panel-event/trigger-toggle-trigger-disabled': 'settled | {} | []',
		'panel-event/change-announced-already-open':
			'settled | {"entries":{"a":{"panel":{"proposal":{"kind":"none"}}}}} | []',
		'panel-event/change-announced-single-holding-two':
			'proposing | {"kind":"proposing","announced":1,"proposal":{"id":0,"value":[],"reason":"trigger-press","source":"click","changes":[{"item":"b","expanded":false}]},"entries":{"b":{"panel":{"proposal":{"kind":"none"}}}}} | [{"type":"announce-value-change","proposal":0,"value":[],"reason":"trigger-press","source":"click"}]',
		'panel-event/change-announced':
			'proposing | {"kind":"proposing","announced":1,"proposal":{"id":0,"value":["a"],"reason":"trigger-press","source":"click","changes":[{"item":"a","expanded":true}]},"entries":{"a":{"panel":{"proposal":{"kind":"none"}}}}} | [{"type":"announce-value-change","proposal":0,"value":["a"],"reason":"trigger-press","source":"click"}]',
		'panel-event/change-announced-multiple':
			'proposing | {"kind":"proposing","announced":1,"proposal":{"id":0,"value":["b","a"],"reason":"trigger-press","source":"click","changes":[{"item":"a","expanded":true}]},"entries":{"a":{"panel":{"proposal":{"kind":"none"}}}}} | [{"type":"announce-value-change","proposal":0,"value":["b","a"],"reason":"trigger-press","source":"click"}]',
		'panel-event/change-announced-stale': 'settled | {} | []',
		'panel-event/change-cancelled': 'settled | {"entries":{"a":{"panel":{"proposal":{"kind":"none"}}}}} | []',
		'panel-event/change-announced-second':
			'proposing | {"kind":"proposing","announced":1,"proposal":{"id":0,"value":[],"reason":"trigger-press","source":"click","changes":[{"item":"b","expanded":false}]},"entries":{"b":{"panel":{"proposal":{"kind":"none"}}}}} | [{"type":"announce-value-change","proposal":0,"value":[],"reason":"trigger-press","source":"click"}]',
		'panel-event/mount-due': 'settled | {} | []',
		'panel-event/mount-due-created': 'settled | {} | []',
		'panel-event/unmount-due': 'settled | {} | []',
		'panel-event/match-found': 'settled | {} | []',
		'panel-event/match-found-disabled': 'settled | {} | []',
		'panel-event/content-changed':
			'settled | {} | [{"type":"panel-command","item":"b","command":{"type":"measure-natural","panel":"pb"}}]',
		'item-open-requested':
			'settled | {"entries":{"b":{"panel":{"announced":1,"proposal":{"kind":"pending","id":0,"expanded":false,"reason":"none","origin":"press","source":"code"}}}}} | [{"type":"panel-command","item":"b","command":{"type":"announce-change","proposal":0,"expanded":false,"reason":"none","source":"code"}}]',
		'item-open-requested/same': 'settled | {} | []',
		'item-open-requested/disabled': 'settled | {} | []',
		'item-open-requested/unknown': 'settled | {} | []',
		'all-open-requested': 'settled | {} | [{"type":"warn-open-all-single"}]',
		'all-open-requested/multiple':
			'proposing | {"kind":"proposing","announced":1,"proposal":{"id":0,"value":["b","a"],"reason":"none","source":"code","changes":[{"item":"a","expanded":true}]}} | [{"type":"announce-value-change","proposal":0,"value":["b","a"],"reason":"none","source":"code"}]',
		'all-open-requested/close':
			'proposing | {"kind":"proposing","announced":1,"proposal":{"id":0,"value":[],"reason":"none","source":"code","changes":[{"item":"b","expanded":false}]}} | [{"type":"announce-value-change","proposal":0,"value":[],"reason":"none","source":"code"}]',
		'all-open-requested/close-locked': 'settled | {} | []',
		'all-open-requested/disabled': 'settled | {} | []',
		'value-change-cancelled': 'settled | {} | []',
		'value-change-cancelled/stale': 'settled | {} | []',
		'value-change-announced': 'settled | {} | []',
		'value-change-announced/controlled': 'settled | {} | []',
		'value-change-announced/item-gone': 'settled | {} | []',
		'value-change-announced/stale': 'settled | {} | []',
		destroyed: 'destroyed | {"kind":"destroyed"} | []',
	},
	proposing: {
		initialized:
			'proposing | {"value":["a"],"entries":{"a":{"lazies":[{"lazy":"la","view":"queued"}],"panel":{"presence":{"kind":"attached","presence":"ra","keepMounted":false,"view":"queued"},"kind":"open","mountAnimation":"suppressed","held":[]}},"b":{"panel":{"change":1,"kind":"closing","extent":{"kind":"auto"},"starting":false}}}} | [{"type":"panel-command","item":"a","command":{"type":"queue-mount","presence":"ra"}},{"type":"queue-lazy","item":"a","lazy":"la"},{"type":"panel-command","item":"a","command":{"type":"suppress-animation","panel":"pa"}},{"type":"panel-command","item":"b","command":{"type":"measure-panel","change":1,"purpose":"closing"}}]',
		'initialized/keep-mounted-ignored':
			'proposing | {"value":[],"hiddenUntilFound":true,"keepMounted":false,"entries":{"a":{"panel":{"panel":{"kind":"attached","panel":"pa","id":null,"hiddenUntilFound":true,"others":[]},"presence":{"kind":"attached","presence":"ra","keepMounted":true,"view":"queued"}}},"b":{"panel":{"change":1,"panel":{"kind":"attached","panel":"pb","id":null,"hiddenUntilFound":true,"others":[]},"presence":{"kind":"attached","presence":"rb","keepMounted":true,"view":"created"},"kind":"closing","extent":{"kind":"auto"},"starting":false}}}} | [{"type":"panel-command","item":"a","command":{"type":"queue-mount","presence":"ra"}},{"type":"warn-root-kept-mounted"},{"type":"panel-command","item":"b","command":{"type":"measure-panel","change":1,"purpose":"closing"}}]',
		'value-input-changed':
			'proposing | {"value":["a"],"entries":{"a":{"lazies":[{"lazy":"la","view":"queued"}],"panel":{"change":1,"presence":{"kind":"attached","presence":"ra","keepMounted":false,"view":"queued"},"kind":"opening","instant":false}},"b":{"panel":{"change":1,"kind":"closing","extent":{"kind":"auto"},"starting":false}}}} | [{"type":"panel-command","item":"a","command":{"type":"queue-mount","presence":"ra"}},{"type":"queue-lazy","item":"a","lazy":"la"},{"type":"panel-command","item":"a","command":{"type":"measure-panel","change":1,"purpose":"opening"}},{"type":"panel-command","item":"b","command":{"type":"measure-panel","change":1,"purpose":"closing"}}]',
		'value-input-changed/empty':
			'proposing | {"value":[],"entries":{"b":{"panel":{"change":1,"kind":"closing","extent":{"kind":"auto"},"starting":false}}}} | [{"type":"panel-command","item":"b","command":{"type":"measure-panel","change":1,"purpose":"closing"}}]',
		'value-input-changed/unbound': 'proposing | {} | []',
		'defaults-input-changed':
			'proposing | {"hiddenUntilFound":true,"entries":{"a":{"panel":{"panel":{"kind":"attached","panel":"pa","id":null,"hiddenUntilFound":true,"others":[]},"presence":{"kind":"attached","presence":"ra","keepMounted":true,"view":"queued"}}},"b":{"panel":{"panel":{"kind":"attached","panel":"pb","id":null,"hiddenUntilFound":true,"others":[]},"presence":{"kind":"attached","presence":"rb","keepMounted":true,"view":"created"}}}}} | [{"type":"panel-command","item":"a","command":{"type":"queue-mount","presence":"ra"}}]',
		'defaults-input-changed/keep-mounted':
			'proposing | {"keepMounted":true,"entries":{"a":{"panel":{"presence":{"kind":"attached","presence":"ra","keepMounted":true,"view":"queued"}}},"b":{"panel":{"presence":{"kind":"attached","presence":"rb","keepMounted":true,"view":"created"}}}}} | [{"type":"panel-command","item":"a","command":{"type":"queue-mount","presence":"ra"}}]',
		'defaults-input-changed/keep-mounted-ignored':
			'proposing | {"hiddenUntilFound":true,"keepMounted":false,"entries":{"a":{"panel":{"panel":{"kind":"attached","panel":"pa","id":null,"hiddenUntilFound":true,"others":[]},"presence":{"kind":"attached","presence":"ra","keepMounted":true,"view":"queued"}}},"b":{"panel":{"panel":{"kind":"attached","panel":"pb","id":null,"hiddenUntilFound":true,"others":[]},"presence":{"kind":"attached","presence":"rb","keepMounted":true,"view":"created"}}}}} | [{"type":"panel-command","item":"a","command":{"type":"queue-mount","presence":"ra"}},{"type":"warn-root-kept-mounted"}]',
		'item-attached':
			'proposing | {"entries":{"order":"a,b,c","c":{"item":"c","value":"c","disabled":false,"trigger":{"kind":"unregistered"},"hiddenUntilFound":null,"keepMounted":null,"lazies":[],"panel":"closed"}}} | []',
		'item-attached/again': 'proposing | {} | []',
		'item-input-changed': 'proposing | {"entries":{"a":{"disabled":true}}} | []',
		'item-input-changed/value':
			'proposing | {"entries":{"b":{"value":"z","panel":{"change":1,"kind":"closing","extent":{"kind":"auto"},"starting":false}}}} | [{"type":"panel-command","item":"b","command":{"type":"measure-panel","change":1,"purpose":"closing"}}]',
		'item-input-changed/unknown': 'proposing | {} | []',
		'item-detached': 'proposing | {"entries":{"order":"a"}} | []',
		'item-detached/closed': 'proposing | {"entries":{"order":"b"}} | []',
		'item-detached/unknown': 'proposing | {} | []',
		'items-ordered': 'proposing | {"entries":{"order":"b,a"}} | []',
		'items-ordered/same': 'proposing | {} | []',
		'trigger-attached':
			'proposing | {"entries":{"a":{"trigger":{"kind":"attached","trigger":"second","id":"custom","disabled":false}}}} | []',
		'trigger-input-changed':
			'proposing | {"entries":{"a":{"trigger":{"kind":"attached","trigger":"ta","id":"renamed","disabled":false}}}} | []',
		'trigger-input-changed/disabled':
			'proposing | {"entries":{"a":{"trigger":{"kind":"attached","trigger":"ta","id":null,"disabled":true}}}} | []',
		'trigger-input-changed/other': 'proposing | {} | []',
		'trigger-detached': 'proposing | {"entries":{"a":{"trigger":{"kind":"detached"}}}} | []',
		'trigger-detached/other': 'proposing | {} | []',
		'trigger-key-pressed': 'proposing | {} | []',
		'trigger-key-pressed/next':
			'proposing | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tb"}]',
		'trigger-key-pressed/next-wraps':
			'proposing | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"ta"}]',
		'trigger-key-pressed/previous':
			'proposing | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"ta"}]',
		'trigger-key-pressed/previous-wraps':
			'proposing | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tc"}]',
		'trigger-key-pressed/home':
			'proposing | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"ta"}]',
		'trigger-key-pressed/end':
			'proposing | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tc"}]',
		'trigger-key-pressed/page-up':
			'proposing | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"ta"}]',
		'trigger-key-pressed/page-down':
			'proposing | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tc"}]',
		'trigger-key-pressed/cross-axis': 'proposing | {} | []',
		'trigger-key-pressed/horizontal':
			'proposing | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tb"}]',
		'trigger-key-pressed/horizontal-back':
			'proposing | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tc"}]',
		'trigger-key-pressed/horizontal-rtl':
			'proposing | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tc"}]',
		'trigger-key-pressed/horizontal-rtl-back':
			'proposing | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tb"}]',
		'trigger-key-pressed/horizontal-cross-axis': 'proposing | {} | []',
		'trigger-key-pressed/modified': 'proposing | {} | []',
		'trigger-key-pressed/cancelled': 'proposing | {} | []',
		'trigger-key-pressed/skips-disabled-item':
			'proposing | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tc"}]',
		'trigger-key-pressed/skips-disabled-trigger':
			'proposing | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tc"}]',
		'trigger-key-pressed/skips-detached-trigger':
			'proposing | {} | [{"type":"prevent-key-default","source":"keydown"},{"type":"focus-trigger","trigger":"tc"}]',
		'trigger-key-pressed/accordion-disabled': 'proposing | {} | [{"type":"prevent-key-default","source":"keydown"}]',
		'trigger-key-pressed/other-trigger': 'proposing | {} | []',
		'trigger-key-pressed/unknown': 'proposing | {} | []',
		'panel-attached':
			'proposing | {"entries":{"a":{"panel":{"panel":{"kind":"attached","panel":"q","id":"custom","hiddenUntilFound":false,"others":[]}}}}} | []',
		'panel-attached/hidden-until-found':
			'proposing | {"entries":{"a":{"hiddenUntilFound":true,"panel":{"panel":{"kind":"attached","panel":"q","id":null,"hiddenUntilFound":true,"others":[]},"presence":{"kind":"attached","presence":"ra","keepMounted":true,"view":"queued"}}}}} | [{"type":"panel-command","item":"a","command":{"type":"queue-mount","presence":"ra"}}]',
		'panel-attached/hidden-until-found-unmounting':
			'proposing | {"entries":{"a":{"hiddenUntilFound":true,"panel":{"panel":{"kind":"attached","panel":"q","id":null,"hiddenUntilFound":true,"others":[]},"presence":{"kind":"attached","presence":"ra","keepMounted":false,"view":"queued"}}}}} | [{"type":"panel-command","item":"a","command":{"type":"queue-mount","presence":"ra"}},{"type":"panel-command","item":"a","command":{"type":"warn-kept-mounted"}}]',
		'panel-attached/visible-under-root-hidden-until-found':
			'proposing | {"entries":{"a":{"hiddenUntilFound":false,"panel":{"panel":{"kind":"attached","panel":"q","id":null,"hiddenUntilFound":false,"others":[]},"presence":{"kind":"attached","presence":"ra","keepMounted":false,"view":"removing"}}}}} | [{"type":"panel-command","item":"a","command":{"type":"queue-unmount","presence":"ra"}}]',
		'panel-attached/second':
			'proposing | {"entries":{"a":{"panel":{"panel":{"kind":"attached","panel":"pa","id":null,"hiddenUntilFound":false,"others":[{"panel":"q","id":null,"hiddenUntilFound":true}]}}}}} | [{"type":"panel-command","item":"a","command":{"type":"report-second-panel","attached":"pa","rejected":"q"}}]',
		'panel-attached/unknown': 'proposing | {} | []',
		'panel-input-changed':
			'proposing | {"entries":{"a":{"panel":{"panel":{"kind":"attached","panel":"pa","id":"renamed","hiddenUntilFound":false,"others":[]}}}}} | []',
		'panel-input-changed/hidden-until-found':
			'proposing | {"entries":{"a":{"hiddenUntilFound":true,"panel":{"panel":{"kind":"attached","panel":"pa","id":null,"hiddenUntilFound":true,"others":[]},"presence":{"kind":"attached","presence":"ra","keepMounted":true,"view":"queued"}}}}} | [{"type":"panel-command","item":"a","command":{"type":"queue-mount","presence":"ra"}}]',
		'panel-input-changed/other': 'proposing | {} | []',
		'panel-detached': 'proposing | {"entries":{"a":{"panel":{"panel":{"kind":"detached"}}}}} | []',
		'panel-detached/visible-under-root-hidden-until-found':
			'proposing | {"entries":{"a":{"panel":{"panel":{"kind":"detached"}}}}} | []',
		'panel-detached/other': 'proposing | {} | []',
		'presence-attached':
			'proposing | {"entries":{"a":{"panel":{"presence":{"kind":"attached","presence":"s","keepMounted":false,"view":"absent"}}}}} | []',
		'presence-attached/root-hidden-until-found':
			'proposing | {"entries":{"a":{"panel":{"presence":{"kind":"attached","presence":"s","keepMounted":true,"view":"queued"}}}}} | [{"type":"panel-command","item":"a","command":{"type":"queue-mount","presence":"s"}}]',
		'presence-attached/root-unmounting-panel-hidden-until-found':
			'proposing | {"entries":{"a":{"panel":{"presence":{"kind":"attached","presence":"s","keepMounted":false,"view":"queued"}}}}} | [{"type":"panel-command","item":"a","command":{"type":"queue-mount","presence":"s"}}]',
		'presence-attached/keep-mounted':
			'proposing | {"entries":{"a":{"keepMounted":true,"panel":{"presence":{"kind":"attached","presence":"s","keepMounted":true,"view":"queued"}}}}} | [{"type":"panel-command","item":"a","command":{"type":"queue-mount","presence":"s"}}]',
		'presence-input-changed':
			'proposing | {"entries":{"a":{"keepMounted":true,"panel":{"presence":{"kind":"attached","presence":"ra","keepMounted":true,"view":"queued"}}}}} | [{"type":"panel-command","item":"a","command":{"type":"queue-mount","presence":"ra"}}]',
		'presence-input-changed/other': 'proposing | {} | []',
		'presence-detached': 'proposing | {"entries":{"a":{"panel":{"presence":{"kind":"none"}}}}} | []',
		'presence-detached/other': 'proposing | {} | []',
		'lazy-attached':
			'proposing | {"entries":{"a":{"lazies":[{"lazy":"la","view":"absent"},{"lazy":"m","view":"absent"}]}}} | []',
		'lazy-attached/open':
			'proposing | {"entries":{"b":{"lazies":[{"lazy":"lb","view":"created"},{"lazy":"m","view":"queued"}]}}} | [{"type":"queue-lazy","item":"b","lazy":"m"}]',
		'lazy-attached/again': 'proposing | {} | []',
		'lazy-attached/unknown': 'proposing | {} | []',
		'lazy-due': 'proposing | {} | []',
		'lazy-due/created': 'proposing | {} | []',
		'lazy-due/other': 'proposing | {} | []',
		'lazy-due/unknown': 'proposing | {} | []',
		'lazy-detached': 'proposing | {"entries":{"a":{"lazies":[]}}} | []',
		'lazy-detached/other': 'proposing | {} | []',
		'panel-event/trigger-pressed':
			'proposing | {"entries":{"a":{"panel":{"announced":2,"proposal":{"kind":"pending","id":1,"expanded":true,"reason":"trigger-press","origin":"press","source":"click"}}}}} | [{"type":"panel-command","item":"a","command":{"type":"announce-change","proposal":1,"expanded":true,"reason":"trigger-press","source":"click"}}]',
		'panel-event/trigger-pressed-open':
			'proposing | {"entries":{"b":{"panel":{"announced":1,"proposal":{"kind":"pending","id":0,"expanded":false,"reason":"trigger-press","origin":"press","source":"click"}}}}} | [{"type":"panel-command","item":"b","command":{"type":"announce-change","proposal":0,"expanded":false,"reason":"trigger-press","source":"click"}}]',
		'panel-event/trigger-pressed-trigger-disabled': 'proposing | {} | []',
		'panel-event/trigger-pressed-disabled': 'proposing | {} | []',
		'panel-event/trigger-pressed-item-disabled': 'proposing | {} | []',
		'panel-event/trigger-pressed-locked': 'proposing | {} | []',
		'panel-event/trigger-pressed-unknown': 'proposing | {} | []',
		'panel-event/program-toggle':
			'proposing | {"entries":{"b":{"panel":{"announced":1,"proposal":{"kind":"pending","id":0,"expanded":false,"reason":"none","origin":"press","source":"code"}}}}} | [{"type":"panel-command","item":"b","command":{"type":"announce-change","proposal":0,"expanded":false,"reason":"none","source":"code"}}]',
		'panel-event/trigger-toggle':
			'proposing | {"entries":{"b":{"panel":{"announced":1,"proposal":{"kind":"pending","id":0,"expanded":false,"reason":"none","origin":"press","source":"code"}}}}} | [{"type":"panel-command","item":"b","command":{"type":"announce-change","proposal":0,"expanded":false,"reason":"none","source":"code"}}]',
		'panel-event/trigger-toggle-trigger-disabled': 'proposing | {} | []',
		'panel-event/change-announced-already-open': 'proposing | {} | []',
		'panel-event/change-announced-single-holding-two':
			'proposing | {"entries":{"b":{"panel":{"proposal":{"kind":"none"}}}}} | []',
		'panel-event/change-announced': 'proposing | {} | []',
		'panel-event/change-announced-multiple': 'proposing | {} | []',
		'panel-event/change-announced-stale': 'proposing | {} | []',
		'panel-event/change-cancelled': 'proposing | {} | []',
		'panel-event/change-announced-second': 'proposing | {"entries":{"b":{"panel":{"proposal":{"kind":"none"}}}}} | []',
		'panel-event/mount-due': 'proposing | {} | []',
		'panel-event/mount-due-created': 'proposing | {} | []',
		'panel-event/unmount-due': 'proposing | {} | []',
		'panel-event/match-found':
			'proposing | {"entries":{"a":{"panel":{"announced":2,"proposal":{"kind":"pending","id":1,"expanded":true,"reason":"none","origin":"match","source":"beforematch"}}}}} | [{"type":"panel-command","item":"a","command":{"type":"announce-change","proposal":1,"expanded":true,"reason":"none","source":"beforematch"}}]',
		'panel-event/match-found-disabled':
			'proposing | {"entries":{"a":{"panel":{"reveal":{"kind":"deciding","skipsMotion":false,"startingStyle":"kept"},"change":1}}}} | [{"type":"panel-command","item":"a","command":{"type":"await-delay","wait":{"kind":"reveal-decision","change":1},"delay":0}}]',
		'panel-event/content-changed':
			'proposing | {} | [{"type":"panel-command","item":"b","command":{"type":"measure-natural","panel":"pb"}}]',
		'item-open-requested':
			'proposing | {"entries":{"b":{"panel":{"announced":1,"proposal":{"kind":"pending","id":0,"expanded":false,"reason":"none","origin":"press","source":"code"}}}}} | [{"type":"panel-command","item":"b","command":{"type":"announce-change","proposal":0,"expanded":false,"reason":"none","source":"code"}}]',
		'item-open-requested/same': 'proposing | {} | []',
		'item-open-requested/disabled': 'proposing | {} | []',
		'item-open-requested/unknown': 'proposing | {} | []',
		'all-open-requested': 'proposing | {} | [{"type":"warn-open-all-single"}]',
		'all-open-requested/multiple': 'proposing | {} | []',
		'all-open-requested/close': 'proposing | {} | []',
		'all-open-requested/close-locked': 'proposing | {} | []',
		'all-open-requested/disabled': 'proposing | {} | []',
		'value-change-cancelled': 'settled | {"kind":"settled"} | []',
		'value-change-cancelled/stale': 'proposing | {} | []',
		'value-change-announced':
			'settled | {"kind":"settled","value":["a"],"entries":{"a":{"lazies":[{"lazy":"la","view":"queued"}],"panel":{"change":1,"presence":{"kind":"attached","presence":"ra","keepMounted":false,"view":"queued"},"kind":"opening","instant":false}},"b":{"panel":{"change":1,"kind":"closing","extent":{"kind":"auto"},"starting":false}}}} | [{"type":"panel-command","item":"a","command":{"type":"queue-mount","presence":"ra"}},{"type":"queue-lazy","item":"a","lazy":"la"},{"type":"emit-value-change","value":["a"]},{"type":"panel-command","item":"a","command":{"type":"emit-change","expanded":true,"reason":"trigger-press","source":"click"}},{"type":"panel-command","item":"a","command":{"type":"measure-panel","change":1,"purpose":"opening"}},{"type":"panel-command","item":"b","command":{"type":"measure-panel","change":1,"purpose":"closing"}}]',
		'value-change-announced/controlled':
			'settled | {"kind":"settled"} | [{"type":"emit-value-change","value":["a"]},{"type":"panel-command","item":"a","command":{"type":"emit-change","expanded":true,"reason":"trigger-press","source":"click"}}]',
		'value-change-announced/item-gone':
			'settled | {"kind":"settled","value":["a"],"entries":{"b":{"panel":{"change":1,"kind":"closing","extent":{"kind":"auto"},"starting":false}}}} | [{"type":"emit-value-change","value":["a"]},{"type":"panel-command","item":"b","command":{"type":"measure-panel","change":1,"purpose":"closing"}}]',
		'value-change-announced/stale': 'proposing | {} | []',
		destroyed: 'destroyed | {"kind":"destroyed"} | []',
	},
	destroyed: {
		initialized: 'destroyed | {} | []',
		'initialized/keep-mounted-ignored': 'destroyed | {} | []',
		'value-input-changed': 'destroyed | {} | []',
		'value-input-changed/empty': 'destroyed | {} | []',
		'value-input-changed/unbound': 'destroyed | {} | []',
		'defaults-input-changed': 'destroyed | {} | []',
		'defaults-input-changed/keep-mounted': 'destroyed | {} | []',
		'defaults-input-changed/keep-mounted-ignored': 'destroyed | {} | []',
		'item-attached': 'destroyed | {} | []',
		'item-attached/again': 'destroyed | {} | []',
		'item-input-changed': 'destroyed | {} | []',
		'item-input-changed/value': 'destroyed | {} | []',
		'item-input-changed/unknown': 'destroyed | {} | []',
		'item-detached': 'destroyed | {} | []',
		'item-detached/closed': 'destroyed | {} | []',
		'item-detached/unknown': 'destroyed | {} | []',
		'items-ordered': 'destroyed | {} | []',
		'items-ordered/same': 'destroyed | {} | []',
		'trigger-attached': 'destroyed | {} | []',
		'trigger-input-changed': 'destroyed | {} | []',
		'trigger-input-changed/disabled': 'destroyed | {} | []',
		'trigger-input-changed/other': 'destroyed | {} | []',
		'trigger-detached': 'destroyed | {} | []',
		'trigger-detached/other': 'destroyed | {} | []',
		'trigger-key-pressed': 'destroyed | {} | []',
		'trigger-key-pressed/next': 'destroyed | {} | []',
		'trigger-key-pressed/next-wraps': 'destroyed | {} | []',
		'trigger-key-pressed/previous': 'destroyed | {} | []',
		'trigger-key-pressed/previous-wraps': 'destroyed | {} | []',
		'trigger-key-pressed/home': 'destroyed | {} | []',
		'trigger-key-pressed/end': 'destroyed | {} | []',
		'trigger-key-pressed/page-up': 'destroyed | {} | []',
		'trigger-key-pressed/page-down': 'destroyed | {} | []',
		'trigger-key-pressed/cross-axis': 'destroyed | {} | []',
		'trigger-key-pressed/horizontal': 'destroyed | {} | []',
		'trigger-key-pressed/horizontal-back': 'destroyed | {} | []',
		'trigger-key-pressed/horizontal-rtl': 'destroyed | {} | []',
		'trigger-key-pressed/horizontal-rtl-back': 'destroyed | {} | []',
		'trigger-key-pressed/horizontal-cross-axis': 'destroyed | {} | []',
		'trigger-key-pressed/modified': 'destroyed | {} | []',
		'trigger-key-pressed/cancelled': 'destroyed | {} | []',
		'trigger-key-pressed/skips-disabled-item': 'destroyed | {} | []',
		'trigger-key-pressed/skips-disabled-trigger': 'destroyed | {} | []',
		'trigger-key-pressed/skips-detached-trigger': 'destroyed | {} | []',
		'trigger-key-pressed/accordion-disabled': 'destroyed | {} | []',
		'trigger-key-pressed/other-trigger': 'destroyed | {} | []',
		'trigger-key-pressed/unknown': 'destroyed | {} | []',
		'panel-attached': 'destroyed | {} | []',
		'panel-attached/hidden-until-found': 'destroyed | {} | []',
		'panel-attached/hidden-until-found-unmounting': 'destroyed | {} | []',
		'panel-attached/visible-under-root-hidden-until-found': 'destroyed | {} | []',
		'panel-attached/second': 'destroyed | {} | []',
		'panel-attached/unknown': 'destroyed | {} | []',
		'panel-input-changed': 'destroyed | {} | []',
		'panel-input-changed/hidden-until-found': 'destroyed | {} | []',
		'panel-input-changed/other': 'destroyed | {} | []',
		'panel-detached': 'destroyed | {} | []',
		'panel-detached/visible-under-root-hidden-until-found': 'destroyed | {} | []',
		'panel-detached/other': 'destroyed | {} | []',
		'presence-attached': 'destroyed | {} | []',
		'presence-attached/root-hidden-until-found': 'destroyed | {} | []',
		'presence-attached/root-unmounting-panel-hidden-until-found': 'destroyed | {} | []',
		'presence-attached/keep-mounted': 'destroyed | {} | []',
		'presence-input-changed': 'destroyed | {} | []',
		'presence-input-changed/other': 'destroyed | {} | []',
		'presence-detached': 'destroyed | {} | []',
		'presence-detached/other': 'destroyed | {} | []',
		'lazy-attached': 'destroyed | {} | []',
		'lazy-attached/open': 'destroyed | {} | []',
		'lazy-attached/again': 'destroyed | {} | []',
		'lazy-attached/unknown': 'destroyed | {} | []',
		'lazy-due': 'destroyed | {} | []',
		'lazy-due/created': 'destroyed | {} | []',
		'lazy-due/other': 'destroyed | {} | []',
		'lazy-due/unknown': 'destroyed | {} | []',
		'lazy-detached': 'destroyed | {} | []',
		'lazy-detached/other': 'destroyed | {} | []',
		'panel-event/trigger-pressed': 'destroyed | {} | []',
		'panel-event/trigger-pressed-open': 'destroyed | {} | []',
		'panel-event/trigger-pressed-trigger-disabled': 'destroyed | {} | []',
		'panel-event/trigger-pressed-disabled': 'destroyed | {} | []',
		'panel-event/trigger-pressed-item-disabled': 'destroyed | {} | []',
		'panel-event/trigger-pressed-locked': 'destroyed | {} | []',
		'panel-event/trigger-pressed-unknown': 'destroyed | {} | []',
		'panel-event/program-toggle': 'destroyed | {} | []',
		'panel-event/trigger-toggle': 'destroyed | {} | []',
		'panel-event/trigger-toggle-trigger-disabled': 'destroyed | {} | []',
		'panel-event/change-announced-already-open': 'destroyed | {} | []',
		'panel-event/change-announced-single-holding-two': 'destroyed | {} | []',
		'panel-event/change-announced': 'destroyed | {} | []',
		'panel-event/change-announced-multiple': 'destroyed | {} | []',
		'panel-event/change-announced-stale': 'destroyed | {} | []',
		'panel-event/change-cancelled': 'destroyed | {} | []',
		'panel-event/change-announced-second': 'destroyed | {} | []',
		'panel-event/mount-due': 'destroyed | {} | []',
		'panel-event/mount-due-created': 'destroyed | {} | []',
		'panel-event/unmount-due': 'destroyed | {} | []',
		'panel-event/match-found': 'destroyed | {} | []',
		'panel-event/match-found-disabled': 'destroyed | {} | []',
		'panel-event/content-changed': 'destroyed | {} | []',
		'item-open-requested': 'destroyed | {} | []',
		'item-open-requested/same': 'destroyed | {} | []',
		'item-open-requested/disabled': 'destroyed | {} | []',
		'item-open-requested/unknown': 'destroyed | {} | []',
		'all-open-requested': 'destroyed | {} | []',
		'all-open-requested/multiple': 'destroyed | {} | []',
		'all-open-requested/close': 'destroyed | {} | []',
		'all-open-requested/close-locked': 'destroyed | {} | []',
		'all-open-requested/disabled': 'destroyed | {} | []',
		'value-change-cancelled': 'destroyed | {} | []',
		'value-change-cancelled/stale': 'destroyed | {} | []',
		'value-change-announced': 'destroyed | {} | []',
		'value-change-announced/controlled': 'destroyed | {} | []',
		'value-change-announced/item-gone': 'destroyed | {} | []',
		'value-change-announced/stale': 'destroyed | {} | []',
		destroyed: 'destroyed | {} | []',
	},
};

function declared(modelSource: string, union: string, discriminant: string): string[] {
	const start = modelSource.search(new RegExp(`export type ${union}\\b`));
	if (start === -1) throw new Error(`${union} is not declared in brn-accordion-model.ts`);
	const end = modelSource.indexOf('\n\n', start);
	const block = modelSource.slice(start, end === -1 ? undefined : end);
	const found = [...block.matchAll(new RegExp(`\\b${discriminant}: '([^']+)'`, 'g'))].map((match) => match[1] ?? '');
	return [...new Set(found)].sort();
}

function head(name: string): string {
	return name.split('/')[0] ?? name;
}

const press = { type: 'trigger-pressed', source: 'click', triggerDisabled: false } as const;

function pressed(item: string, proposal: number): readonly TestEvent[] {
	return [
		{ type: 'panel-event', item, event: press },
		{ type: 'panel-event', item, event: { type: 'change-announced', proposal } },
	];
}

describe('accordion transition table', () => {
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
		let commandTypes: string[] = [];
		let triggerKinds: string[] = [];

		it('reads the declared kinds, event types and command types', async () => {
			const source = await commands.readFile('accordion-next/src/lib/model/brn-accordion-model.ts');
			stateKinds = [...declared(source, 'BrnAccordionLive', 'kind'), ...declared(source, 'BrnAccordionState', 'kind')];
			eventTypes = declared(source, 'BrnAccordionEvent', 'type');
			commandTypes = declared(source, 'BrnAccordionCommand', 'type');
			triggerKinds = declared(source, 'BrnAccordionTriggerSlot', 'kind');
			expect(eventTypes.length).toBeGreaterThan(0);
			expect(commandTypes.length).toBeGreaterThan(0);
		});

		it('has a row for every state kind, and every row starts in its kind', () => {
			expect([...new Set(Object.keys(table).map(head))].sort()).toEqual([...stateKinds].sort());
			for (const row of Object.keys(starts) as Row[]) expect(starts[row].kind).toBe(head(row));
		});

		it('has a column for every event type, and every row has every column', () => {
			expect([...new Set(Object.keys(columns).map(head))].sort()).toEqual(eventTypes);
			for (const column of Object.keys(columns) as ColumnName[]) expect(columns[column].event.type).toBe(head(column));
			for (const row of Object.keys(table) as Row[]) {
				expect(Object.keys(table[row]).sort()).toEqual(Object.keys(columns).sort());
			}
		});

		it('produces every command type and every trigger slot somewhere in the table', () => {
			const cells = Object.values(table).flatMap((row) => Object.values(row));
			for (const type of commandTypes) {
				expect(cells.some((cell) => cell.includes(`{"type":"${type}"`))).toBe(true);
			}
			expect(triggerKinds).toEqual(['attached', 'detached', 'unregistered']);
			for (const kind of triggerKinds) {
				expect(cells.some((cell) => cell.includes(`"trigger":{"kind":"${kind}"`))).toBe(true);
			}
		});
	});
});

describe('accordion model', () => {
	const initial = brnInitialAccordionState<TestRefs>();

	test('starts settled, with no value and no items', () => {
		expect(initial).toEqual({
			kind: 'settled',
			value: [],
			hiddenUntilFound: false,
			keepMounted: null,
			entries: [],
			announced: 0,
		});
		expect(brnAccordionValueOf(initial)).toEqual([]);
		expect(brnAccordionAnyOpen(initial)).toBe(false);
	});

	test('a press asks the item first, then the accordion, and only then moves the panels', () => {
		const asked = nextBrnAccordionState(
			starts['settled/items'],
			{ type: 'panel-event', item: 'a', event: press },
			context,
			panels,
		);
		expect(asked.commands).toEqual([
			{
				type: 'panel-command',
				item: 'a',
				command: {
					type: 'announce-change',
					proposal: PROPOSAL,
					expanded: true,
					reason: 'trigger-press',
					source: 'click',
				},
			},
		]);
		expect(brnAccordionItemOpen(asked.state, 'a')).toBe(false);
		const proposed = nextBrnAccordionState(
			asked.state,
			{ type: 'panel-event', item: 'a', event: { type: 'change-announced', proposal: PROPOSAL } },
			context,
			panels,
		);
		expect(proposed.commands.map((command) => command.type)).toEqual(['announce-value-change']);
		expect(brnAccordionItemOpen(proposed.state, 'a')).toBe(false);
		const moved = nextBrnAccordionState(
			proposed.state,
			{ type: 'value-change-announced', proposal: PROPOSAL },
			context,
			panels,
		);
		expect(brnAccordionValueOf(moved.state)).toEqual(['a']);
		expect(brnAccordionItemOpen(moved.state, 'a')).toBe(true);
		expect(brnAccordionItemOpen(moved.state, 'b')).toBe(false);
		expect(brnAccordionPanelOf(moved.state, 'a')?.kind).toBe('opening');
		expect(brnAccordionPanelOf(moved.state, 'b')?.kind).toBe('closing');
	});

	test('a single accordion closes its open item on a second press, a multiple one keeps the others', () => {
		const closed = run(starts['settled/items'], [...pressed('b', 0), { type: 'value-change-announced', proposal: 0 }]);
		expect(brnAccordionValueOf(closed)).toEqual([]);
		const multiple = { ...context, multiple: true };
		const both = run(
			starts['settled/items'],
			[...pressed('a', 0), { type: 'value-change-announced', proposal: 0 }],
			multiple,
		);
		expect(brnAccordionValueOf(both)).toEqual(['b', 'a']);
		const one = run(both, [...pressed('b', 0), { type: 'value-change-announced', proposal: 1 }], multiple);
		expect(brnAccordionValueOf(one)).toEqual(['a']);
	});

	test('an item value that is an array is kept whole in a multiple accordion', () => {
		const pair = ['section', 'details'];
		const attached = run(initial, [{ type: 'item-attached', item: 'a', value: pair, disabled: false }]);
		const opened = run(attached, [...pressed('a', 0), { type: 'value-change-announced', proposal: 0 }], {
			...context,
			multiple: true,
		});
		expect(brnAccordionValueOf(opened)).toEqual([pair]);
	});

	test('a cancelled item change never reaches the accordion value', () => {
		const cancelled = run(starts['settled/asking'], [
			{ type: 'panel-event', item: 'a', event: { type: 'change-cancelled', proposal: PROPOSAL } },
			{ type: 'panel-event', item: 'a', event: { type: 'change-announced', proposal: PROPOSAL } },
		]);
		expect(cancelled.kind).toBe('settled');
		expect(brnAccordionValueOf(cancelled)).toEqual(['b']);
	});

	test('a cancelled value change leaves every panel where it was', () => {
		const cancelled = run(starts.proposing, [
			{ type: 'value-change-cancelled', proposal: PROPOSAL },
			{ type: 'value-change-announced', proposal: PROPOSAL },
		]);
		expect(cancelled.kind).toBe('settled');
		expect(brnAccordionValueOf(cancelled)).toEqual(['b']);
		expect(brnAccordionPanelOf(cancelled, 'a')?.kind).toBe('closed');
		expect(brnAccordionPanelOf(cancelled, 'b')?.kind).toBe('open');
	});

	test('a controlled accordion announces and emits, and moves only when its value input does', () => {
		const controlled = { ...context, controlled: true };
		const emitted = nextBrnAccordionState(
			starts.proposing,
			{ type: 'value-change-announced', proposal: PROPOSAL },
			controlled,
			panels,
		);
		expect(emitted.commands).toEqual([
			{ type: 'emit-value-change', value: ['a'] },
			{
				type: 'panel-command',
				item: 'a',
				command: { type: 'emit-change', expanded: true, reason: 'trigger-press', source: 'click' },
			},
		]);
		expect(brnAccordionValueOf(emitted.state)).toEqual(['b']);
		const bound = run(emitted.state, [{ type: 'value-input-changed', value: ['a'] }], controlled);
		expect(brnAccordionItemOpen(bound, 'a')).toBe(true);
		expect(brnAccordionItemOpen(bound, 'b')).toBe(false);
	});

	test('a change raised while another one is being announced is dropped', () => {
		const second = nextBrnAccordionState(
			run(starts.proposing, [{ type: 'panel-event', item: 'b', event: press }]),
			{ type: 'panel-event', item: 'b', event: { type: 'change-announced', proposal: PROPOSAL } },
			context,
			panels,
		);
		expect(second.commands).toEqual([]);
		expect(second.state.kind === 'proposing' && second.state.proposal.value).toEqual(['a']);
	});

	test('the open item of a single accordion that may not collapse is locked', () => {
		const fixed = { ...context, collapsible: false };
		expect(brnAccordionItemLocked(starts['settled/items'], 'b', fixed)).toBe(true);
		expect(brnAccordionItemLocked(starts['settled/items'], 'a', fixed)).toBe(false);
		expect(brnAccordionItemLocked(starts['settled/items'], 'b', { ...fixed, multiple: true })).toBe(false);
		expect(brnAccordionItemLocked(starts['settled/items'], 'b', context)).toBe(false);
		const other = run(
			starts['settled/items'],
			[...pressed('a', 0), { type: 'value-change-announced', proposal: 0 }],
			fixed,
		);
		expect(brnAccordionValueOf(other)).toEqual(['a']);
	});

	test('an item that renders while its value is already open starts open without an opening animation', () => {
		const late = nextBrnAccordionState(
			run(initial, [{ type: 'initialized', value: ['late'], hiddenUntilFound: false, keepMounted: null }]),
			{ type: 'item-attached', item: 'x', value: 'late', disabled: false },
			context,
			panels,
		);
		const panel = brnAccordionPanelOf(late.state, 'x');
		expect(panel?.kind === 'open' && panel.mountAnimation).toBe('suppressed');
	});

	test('settles at once when no frame can be awaited: a refused frame wait moves the item panel on', () => {
		const moved = run(starts['settled/items'], [...pressed('a', 0), { type: 'value-change-announced', proposal: 0 }]);
		const opening = brnAccordionPanelOf(moved, 'a');
		expect(opening?.kind).toBe('opening');
		const change = opening?.kind === 'opening' ? opening.change : -1;
		const size = { width: brnPx(100), height: brnPx(40) };
		const measurement = { motion: 'transition', size, held: [], override: null } as const;
		const entering = run(moved, [
			{ type: 'panel-event', item: 'a', event: { type: 'panel-measured', panel: 'pa', change, measurement } },
		]);
		expect(brnAccordionPanelOf(entering, 'a')?.kind).toBe('entering');
		const refused = brnAccordionPanelEventOf<TestRefs>(
			brnCollapsibleWaitEndEvent({
				command: 'after-frame',
				token: { kind: 'opening-frame', change },
				outcome: 'refused',
			}),
		);
		expect(refused).toEqual({ type: 'wait-ended', wait: { kind: 'opening-frame', change } });
		const settled = refused === null ? entering : run(entering, [{ type: 'panel-event', item: 'a', event: refused }]);
		expect(brnAccordionPanelOf(settled, 'a')?.kind).toBe('settling');
	});

	test('items are indexed in the order the document reports', () => {
		expect(brnAccordionIndexOf(starts['settled/items'], 'a')).toBe(0);
		expect(brnAccordionIndexOf(starts['settled/items'], 'b')).toBe(1);
		const reordered = run(starts['settled/items'], [{ type: 'items-ordered', items: ['b', 'z', 'a'] }]);
		expect(brnAccordionIndexOf(reordered, 'b')).toBe(0);
		expect(brnAccordionIndexOf(reordered, 'a')).toBe(1);
		expect(brnAccordionIndexOf(reordered, 'z')).toBe(-1);
		expect(brnAccordionIndexOf({ kind: 'destroyed' }, 'a')).toBe(-1);
	});

	test('the panel is labelled by the trigger id, the generated one unless the trigger has its own, and by nothing once the trigger is gone', () => {
		const state = starts['settled/items'];
		expect(brnAccordionTriggerId(state, 'a', 'generated')).toBe('generated');
		expect(brnAccordionTriggerId(state, 'z', 'generated')).toBe('generated');
		const named = run(state, [
			{ type: 'trigger-input-changed', item: 'a', trigger: 'ta', id: 'custom', disabled: false },
		]);
		expect(brnAccordionTriggerId(named, 'a', 'generated')).toBe('custom');
		const cleared = run(named, [
			{ type: 'trigger-input-changed', item: 'a', trigger: 'ta', id: null, disabled: false },
		]);
		expect(brnAccordionTriggerId(cleared, 'a', 'generated')).toBe('generated');
		const gone = run(named, [{ type: 'trigger-detached', item: 'a', trigger: 'ta' }]);
		expect(brnAccordionTriggerId(gone, 'a', 'generated')).toBe(null);
		const back = run(gone, [{ type: 'trigger-attached', item: 'a', trigger: 'next', id: null, disabled: false }]);
		expect(brnAccordionTriggerId(back, 'a', 'generated')).toBe('generated');
	});

	test('a panel inherits hiddenUntilFound from the accordion until it sets its own', () => {
		const inherited = run(starts['settled/items'], [
			{ type: 'defaults-input-changed', hiddenUntilFound: true, keepMounted: null },
		]);
		const found = (state: typeof inherited, item: string) => {
			const panel = brnAccordionPanelOf(state, item);
			return (
				panel !== null && panel.kind !== 'destroyed' && panel.panel.kind === 'attached' && panel.panel.hiddenUntilFound
			);
		};
		expect(found(inherited, 'a')).toBe(true);
		const own = run(inherited, [
			{ type: 'panel-input-changed', item: 'a', panel: 'pa', id: null, hiddenUntilFound: false },
		]);
		expect(found(own, 'a')).toBe(false);
		expect(found(own, 'b')).toBe(true);
		const back = run(own, [{ type: 'defaults-input-changed', hiddenUntilFound: false, keepMounted: null }]);
		expect(found(back, 'b')).toBe(false);
	});

	test('a presence follows the accordion keepMounted until it sets its own, and stays rendered while a root hiddenUntilFound panel could still appear', () => {
		const mounted = (state: ReturnType<typeof run>, item: string) => {
			const panel = brnAccordionPanelOf(state, item);
			return panel !== null && panel.kind !== 'destroyed' && panel.presence.kind === 'attached' && panel.presence.view;
		};
		expect(mounted(starts['settled/items'], 'a')).toBe('absent');
		const kept = run(starts['settled/items'], [
			{ type: 'defaults-input-changed', hiddenUntilFound: false, keepMounted: true },
		]);
		expect(mounted(kept, 'a')).toBe('created');
		const own = run(kept, [{ type: 'presence-input-changed', item: 'a', presence: 'ra', keepMounted: false }]);
		expect(mounted(own, 'a')).toBe('absent');
		const searching = run(initial, [
			{ type: 'initialized', value: [], hiddenUntilFound: true, keepMounted: null },
			{ type: 'item-attached', item: 'a', value: 'a', disabled: false },
			{ type: 'presence-attached', item: 'a', presence: 'ra', keepMounted: null },
		]);
		expect(mounted(searching, 'a')).toBe('created');
		const visible = run(searching, [
			{ type: 'panel-attached', item: 'a', panel: 'pa', id: null, hiddenUntilFound: false },
		]);
		expect(mounted(visible, 'a')).toBe('absent');
	});

	test('the value input of the accordion opens and closes an item without asking or emitting', () => {
		const opened = nextBrnAccordionState(
			starts['settled/items'],
			{ type: 'value-input-changed', value: ['a'] },
			context,
			panels,
		);
		expect(JSON.stringify(opened.commands)).not.toMatch(/announce-|emit-/);
		expect(brnAccordionValueOf(opened.state)).toEqual(['a']);
		const closed = nextBrnAccordionState(opened.state, { type: 'value-input-changed', value: [] }, context, panels);
		expect(JSON.stringify(closed.commands)).not.toMatch(/announce-|emit-/);
		expect(brnAccordionValueOf(closed.state)).toEqual([]);
		const both = run(starts['settled/items'], [{ type: 'value-input-changed', value: ['b', 'a'] }], {
			...context,
			multiple: true,
		});
		expect(brnAccordionValueOf(both)).toEqual(['b', 'a']);
	});

	test('lazy content renders the first time its item is open, and never again', () => {
		const opened = nextBrnAccordionState(
			starts['settled/items'],
			{ type: 'value-input-changed', value: ['a'] },
			context,
			panels,
		);
		expect(opened.commands.filter((command) => command.type === 'queue-lazy')).toEqual([
			{ type: 'queue-lazy', item: 'a', lazy: 'la' },
		]);
		const due = (lazy: string): TestEvent => ({ type: 'lazy-due', item: 'a', lazy });
		const rendered = nextBrnAccordionState(opened.state, due('la'), context, panels);
		expect(rendered.commands).toEqual([{ type: 'render-lazy', lazy: 'la' }]);
		expect(nextBrnAccordionState(rendered.state, due('la'), context, panels).commands).toEqual([]);
		const closed = nextBrnAccordionState(rendered.state, { type: 'value-input-changed', value: [] }, context, panels);
		const again = nextBrnAccordionState(closed.state, { type: 'value-input-changed', value: ['a'] }, context, panels);
		const lazies = ['queue-lazy', 'render-lazy'];
		expect([...closed.commands, ...again.commands].filter(({ type }) => lazies.includes(type))).toEqual([]);
		const late = nextBrnAccordionState(again.state, { type: 'lazy-attached', item: 'a', lazy: 'm' }, context, panels);
		expect(late.commands).toEqual([{ type: 'queue-lazy', item: 'a', lazy: 'm' }]);
		expect(nextBrnAccordionState(late.state, due('m'), context, panels).commands).toEqual([
			{ type: 'render-lazy', lazy: 'm' },
		]);
	});

	test('lazy content whose item closes before it is due is not created, and is asked for again on the next open', () => {
		const value = (...items: string[]): TestEvent => ({ type: 'value-input-changed', value: items });
		const due: TestEvent = { type: 'lazy-due', item: 'a', lazy: 'la' };
		const opened = nextBrnAccordionState(starts['settled/items'], value('a'), context, panels);
		const closed = nextBrnAccordionState(opened.state, value(), context, panels);
		expect(nextBrnAccordionState(closed.state, due, context, panels)).toEqual({ state: closed.state, commands: [] });
		const again = nextBrnAccordionState(closed.state, value('a'), context, panels);
		expect(again.commands).toContainEqual({ type: 'queue-lazy', item: 'a', lazy: 'la' });
		expect(nextBrnAccordionState(again.state, due, context, panels).commands).toEqual([
			{ type: 'render-lazy', lazy: 'la' },
		]);
	});

	test('what an item creates is queued before any command that runs code of the app', () => {
		const asked = run(starts['settled/items'], pressed('a', 0).slice(0, 1));
		const announced = nextBrnAccordionState(asked, pressed('a', 0)[1]!, context, panels);
		const last = nextBrnAccordionState(
			announced.state,
			{ type: 'value-change-announced', proposal: PROPOSAL },
			context,
			panels,
		);
		const names = last.commands.map((command) =>
			command.type === 'panel-command' ? command.command.type : command.type,
		);
		expect(names.slice(0, 3)).toEqual(['queue-mount', 'queue-lazy', 'emit-value-change']);
	});

	test('nothing moves after the accordion is destroyed', () => {
		const destroyed = run(starts['settled/items'], [{ type: 'destroyed' }]);
		expect(run(destroyed, pressed('a', 0))).toEqual({ kind: 'destroyed' });
		expect(brnAccordionItemOpen(destroyed, 'b')).toBe(false);
		expect(brnAccordionPanelOf(destroyed, 'b')).toBe(null);
	});
});
