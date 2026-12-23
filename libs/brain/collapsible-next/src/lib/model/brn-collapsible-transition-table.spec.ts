import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import {
	brnCollapsibleControls,
	brnCollapsibleEndingStyle,
	brnCollapsibleEntering,
	brnCollapsibleExiting,
	brnCollapsibleExpanded,
	brnCollapsibleHidden,
	brnCollapsiblePanelHeight,
	brnCollapsiblePanelWidth,
	brnCollapsibleStartingStyle,
	brnCollapsibleStatus,
} from './brn-collapsible-derived';
import { brnInitialCollapsibleState } from './brn-collapsible-model';
import { brnCollapsibleWaitEndEvent } from './brn-collapsible-motion';
import { nextBrnCollapsibleState } from './brn-collapsible-steps';
import {
	CHANGE,
	type ColumnName,
	columns,
	context,
	outcomeOf,
	OVERRIDE,
	PANEL,
	PRESENCE,
	type Row,
	rowOf,
	SIZE,
	starts,
	SUPPRESSED,
	type TestEvent,
	type TestState,
} from './brn-collapsible-table-fixture.test';

const table: Record<Row, Record<ColumnName, string>> = {
	closed: {
		initialized:
			'open/suppressed+queued | {"presence":{"kind":"attached","presence":"r","keepMounted":false,"view":"queued"},"kind":"open","mountAnimation":"suppressed","held":[]} | [{"type":"queue-mount","presence":"r"},{"type":"suppress-animation","panel":"p"}]',
		'initialized/collapsed': 'closed | {} | []',
		'expanded-input-changed':
			'opening+queued | {"change":4,"presence":{"kind":"attached","presence":"r","keepMounted":false,"view":"queued"},"kind":"opening","instant":false} | [{"type":"queue-mount","presence":"r"},{"type":"measure-panel","change":4,"purpose":"opening"}]',
		'expanded-input-changed/collapsed': 'closed | {} | []',
		'expanded-input-changed/unbound': 'closed | {} | []',
		'trigger-pressed':
			'closed+proposal | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":true,"reason":"trigger-press","origin":"press","source":"click"}} | [{"type":"announce-change","proposal":5,"expanded":true,"reason":"trigger-press","source":"click"}]',
		'trigger-pressed/disabled': 'closed | {} | []',
		'trigger-pressed/trigger-disabled': 'closed | {} | []',
		'program-toggle':
			'closed+proposal | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":true,"reason":"none","origin":"press","source":"code"}} | [{"type":"announce-change","proposal":5,"expanded":true,"reason":"none","source":"code"}]',
		'program-toggle/disabled': 'closed | {} | []',
		'trigger-toggle':
			'closed+proposal | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":true,"reason":"none","origin":"press","source":"code"}} | [{"type":"announce-change","proposal":5,"expanded":true,"reason":"none","source":"code"}]',
		'trigger-toggle/disabled': 'closed | {} | []',
		'trigger-toggle/trigger-disabled': 'closed | {} | []',
		'match-found':
			'closed+proposal | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":true,"reason":"none","origin":"match","source":"beforematch"}} | [{"type":"announce-change","proposal":5,"expanded":true,"reason":"none","source":"beforematch"}]',
		'match-found/disabled':
			'closed/deciding | {"change":4,"reveal":{"kind":"deciding","skipsMotion":false,"startingStyle":"kept"}} | [{"type":"await-delay","wait":{"kind":"reveal-decision","change":4},"delay":0}]',
		'change-cancelled': 'closed | {} | []',
		'change-cancelled/stale': 'closed | {} | []',
		'change-announced': 'closed | {} | []',
		'change-announced/controlled': 'closed | {} | []',
		'change-announced/stale': 'closed | {} | []',
		'panel-attached':
			'closed | {"panel":{"kind":"attached","panel":"q","id":"custom","hiddenUntilFound":false,"others":[]}} | []',
		'panel-attached/hidden-until-found':
			'closed~found+queued | {"panel":{"kind":"attached","panel":"q","id":null,"hiddenUntilFound":true,"others":[]},"presence":{"kind":"attached","presence":"r","keepMounted":false,"view":"queued"}} | [{"type":"queue-mount","presence":"r"},{"type":"warn-kept-mounted"}]',
		'panel-attached/second':
			'closed | {"panel":{"kind":"attached","panel":"p","id":null,"hiddenUntilFound":false,"others":[{"panel":"q","id":"custom","hiddenUntilFound":false}]}} | [{"type":"report-second-panel","attached":"p","rejected":"q"}]',
		'panel-attached/again':
			'closed | {"panel":{"kind":"attached","panel":"p","id":"custom","hiddenUntilFound":false,"others":[]}} | []',
		'panel-input-changed':
			'closed | {"panel":{"kind":"attached","panel":"p","id":"renamed","hiddenUntilFound":false,"others":[]}} | []',
		'panel-input-changed/hidden-until-found':
			'closed~found+queued | {"panel":{"kind":"attached","panel":"p","id":null,"hiddenUntilFound":true,"others":[]},"presence":{"kind":"attached","presence":"r","keepMounted":false,"view":"queued"}} | [{"type":"queue-mount","presence":"r"},{"type":"warn-kept-mounted"}]',
		'panel-input-changed/other': 'closed | {} | []',
		'panel-detached': 'closed | {"panel":{"kind":"detached"}} | []',
		'panel-detached/other': 'closed | {} | []',
		'animation-suppressed': 'closed | {} | []',
		'animation-suppressed/other': 'closed | {} | []',
		'presence-attached':
			'closed | {"presence":{"kind":"attached","presence":"s","keepMounted":false,"view":"absent"}} | []',
		'presence-attached/keep-mounted':
			'closed+queued | {"presence":{"kind":"attached","presence":"s","keepMounted":true,"view":"queued"}} | [{"type":"queue-mount","presence":"s"}]',
		'presence-input-changed':
			'closed+queued | {"presence":{"kind":"attached","presence":"r","keepMounted":true,"view":"queued"}} | [{"type":"queue-mount","presence":"r"}]',
		'presence-input-changed/same': 'closed | {} | []',
		'presence-input-changed/other': 'closed | {} | []',
		'presence-detached': 'closed | {"presence":{"kind":"none"}} | []',
		'presence-detached/other': 'closed | {} | []',
		'mount-due': 'closed | {} | []',
		'mount-due/other': 'closed | {} | []',
		'unmount-due': 'closed | {} | []',
		'unmount-due/other': 'closed | {} | []',
		'panel-measured': 'closed | {} | []',
		'panel-measured/animation': 'closed | {} | []',
		'panel-measured/none': 'closed | {} | []',
		'panel-measured/empty': 'closed | {} | []',
		'panel-measured/held':
			'closed | {} | [{"type":"restore-styles","panel":"p","styles":[{"property":"justify-content","value":"center","priority":""},{"property":"transition-duration","value":"123ms","priority":""}]}]',
		'panel-measured/stale': 'closed | {} | []',
		'panel-missing': 'closed | {} | []',
		'panel-missing/stale': 'closed | {} | []',
		'wait-ended/opening-frame': 'closed | {} | []',
		'wait-ended/entered': 'closed | {} | []',
		'wait-ended/closing-frame': 'closed | {} | []',
		'wait-ended/ending-frame': 'closed | {} | []',
		'wait-ended/exited': 'closed | {} | []',
		'wait-ended/reveal-decision': 'closed | {} | []',
		'wait-ended/reveal-revert': 'closed | {} | []',
		'wait-ended/stale': 'closed | {} | []',
		'content-changed': 'closed | {} | []',
		'content-changed/other': 'closed | {} | []',
		'match-found/other': 'closed | {} | []',
		'wait-interrupted': 'closed | {} | []',
		'wait-interrupted/entered': 'closed | {} | []',
		'wait-interrupted/stale': 'closed | {} | []',
		'natural-measured': 'closed | {} | []',
		'natural-measured/other': 'closed | {} | []',
		'natural-unavailable': 'closed | {} | []',
		destroyed: 'destroyed | {"kind":"destroyed"} | []',
	},
	'closed+removing': {
		initialized:
			'open/suppressed | {"presence":{"kind":"attached","presence":"r","keepMounted":false,"view":"created"},"kind":"open","mountAnimation":"suppressed","held":[]} | [{"type":"suppress-animation","panel":"p"}]',
		'initialized/collapsed': 'closed+removing | {} | []',
		'expanded-input-changed':
			'opening | {"change":4,"presence":{"kind":"attached","presence":"r","keepMounted":false,"view":"created"},"kind":"opening","instant":false} | [{"type":"measure-panel","change":4,"purpose":"opening"}]',
		'expanded-input-changed/collapsed': 'closed+removing | {} | []',
		'expanded-input-changed/unbound': 'closed+removing | {} | []',
		'trigger-pressed':
			'closed+proposal+removing | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":true,"reason":"trigger-press","origin":"press","source":"click"}} | [{"type":"announce-change","proposal":5,"expanded":true,"reason":"trigger-press","source":"click"}]',
		'trigger-pressed/disabled': 'closed+removing | {} | []',
		'trigger-pressed/trigger-disabled': 'closed+removing | {} | []',
		'program-toggle':
			'closed+proposal+removing | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":true,"reason":"none","origin":"press","source":"code"}} | [{"type":"announce-change","proposal":5,"expanded":true,"reason":"none","source":"code"}]',
		'program-toggle/disabled': 'closed+removing | {} | []',
		'trigger-toggle':
			'closed+proposal+removing | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":true,"reason":"none","origin":"press","source":"code"}} | [{"type":"announce-change","proposal":5,"expanded":true,"reason":"none","source":"code"}]',
		'trigger-toggle/disabled': 'closed+removing | {} | []',
		'trigger-toggle/trigger-disabled': 'closed+removing | {} | []',
		'match-found':
			'closed+proposal+removing | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":true,"reason":"none","origin":"match","source":"beforematch"}} | [{"type":"announce-change","proposal":5,"expanded":true,"reason":"none","source":"beforematch"}]',
		'match-found/disabled':
			'closed/deciding+removing | {"change":4,"reveal":{"kind":"deciding","skipsMotion":false,"startingStyle":"kept"}} | [{"type":"await-delay","wait":{"kind":"reveal-decision","change":4},"delay":0}]',
		'change-cancelled': 'closed+removing | {} | []',
		'change-cancelled/stale': 'closed+removing | {} | []',
		'change-announced': 'closed+removing | {} | []',
		'change-announced/controlled': 'closed+removing | {} | []',
		'change-announced/stale': 'closed+removing | {} | []',
		'panel-attached':
			'closed+removing | {"panel":{"kind":"attached","panel":"q","id":"custom","hiddenUntilFound":false,"others":[]}} | []',
		'panel-attached/hidden-until-found':
			'closed~found | {"panel":{"kind":"attached","panel":"q","id":null,"hiddenUntilFound":true,"others":[]},"presence":{"kind":"attached","presence":"r","keepMounted":false,"view":"created"}} | [{"type":"warn-kept-mounted"}]',
		'panel-attached/second':
			'closed+removing | {"panel":{"kind":"attached","panel":"p","id":null,"hiddenUntilFound":false,"others":[{"panel":"q","id":"custom","hiddenUntilFound":false}]}} | [{"type":"report-second-panel","attached":"p","rejected":"q"}]',
		'panel-attached/again':
			'closed+removing | {"panel":{"kind":"attached","panel":"p","id":"custom","hiddenUntilFound":false,"others":[]}} | []',
		'panel-input-changed':
			'closed+removing | {"panel":{"kind":"attached","panel":"p","id":"renamed","hiddenUntilFound":false,"others":[]}} | []',
		'panel-input-changed/hidden-until-found':
			'closed~found | {"panel":{"kind":"attached","panel":"p","id":null,"hiddenUntilFound":true,"others":[]},"presence":{"kind":"attached","presence":"r","keepMounted":false,"view":"created"}} | [{"type":"warn-kept-mounted"}]',
		'panel-input-changed/other': 'closed+removing | {} | []',
		'panel-detached': 'closed+removing | {"panel":{"kind":"detached"}} | []',
		'panel-detached/other': 'closed+removing | {} | []',
		'animation-suppressed': 'closed+removing | {} | []',
		'animation-suppressed/other': 'closed+removing | {} | []',
		'presence-attached':
			'closed | {"presence":{"kind":"attached","presence":"s","keepMounted":false,"view":"absent"}} | []',
		'presence-attached/keep-mounted':
			'closed+queued | {"presence":{"kind":"attached","presence":"s","keepMounted":true,"view":"queued"}} | [{"type":"queue-mount","presence":"s"}]',
		'presence-input-changed':
			'closed | {"presence":{"kind":"attached","presence":"r","keepMounted":true,"view":"created"}} | []',
		'presence-input-changed/same': 'closed+removing | {} | []',
		'presence-input-changed/other': 'closed+removing | {} | []',
		'presence-detached': 'closed | {"presence":{"kind":"none"}} | []',
		'presence-detached/other': 'closed+removing | {} | []',
		'mount-due': 'closed+removing | {} | []',
		'mount-due/other': 'closed+removing | {} | []',
		'unmount-due':
			'closed | {"presence":{"kind":"attached","presence":"r","keepMounted":false,"view":"absent"}} | [{"type":"unmount-panel","presence":"r"}]',
		'unmount-due/other': 'closed+removing | {} | []',
		'panel-measured': 'closed+removing | {} | []',
		'panel-measured/animation': 'closed+removing | {} | []',
		'panel-measured/none': 'closed+removing | {} | []',
		'panel-measured/empty': 'closed+removing | {} | []',
		'panel-measured/held':
			'closed+removing | {} | [{"type":"restore-styles","panel":"p","styles":[{"property":"justify-content","value":"center","priority":""},{"property":"transition-duration","value":"123ms","priority":""}]}]',
		'panel-measured/stale': 'closed+removing | {} | []',
		'panel-missing': 'closed+removing | {} | []',
		'panel-missing/stale': 'closed+removing | {} | []',
		'wait-ended/opening-frame': 'closed+removing | {} | []',
		'wait-ended/entered': 'closed+removing | {} | []',
		'wait-ended/closing-frame': 'closed+removing | {} | []',
		'wait-ended/ending-frame': 'closed+removing | {} | []',
		'wait-ended/exited': 'closed+removing | {} | []',
		'wait-ended/reveal-decision': 'closed+removing | {} | []',
		'wait-ended/reveal-revert': 'closed+removing | {} | []',
		'wait-ended/stale': 'closed+removing | {} | []',
		'content-changed': 'closed+removing | {} | []',
		'content-changed/other': 'closed+removing | {} | []',
		'match-found/other': 'closed+removing | {} | []',
		'wait-interrupted': 'closed+removing | {} | []',
		'wait-interrupted/entered': 'closed+removing | {} | []',
		'wait-interrupted/stale': 'closed+removing | {} | []',
		'natural-measured': 'closed+removing | {} | []',
		'natural-measured/other': 'closed+removing | {} | []',
		'natural-unavailable': 'closed+removing | {} | []',
		destroyed: 'destroyed | {"kind":"destroyed"} | []',
	},
	'closed+proposal': {
		initialized:
			'open/suppressed+proposal+queued | {"presence":{"kind":"attached","presence":"r","keepMounted":false,"view":"queued"},"kind":"open","mountAnimation":"suppressed","held":[]} | [{"type":"queue-mount","presence":"r"},{"type":"suppress-animation","panel":"p"}]',
		'initialized/collapsed': 'closed+proposal | {} | []',
		'expanded-input-changed':
			'opening+proposal+queued | {"change":4,"presence":{"kind":"attached","presence":"r","keepMounted":false,"view":"queued"},"kind":"opening","instant":false} | [{"type":"queue-mount","presence":"r"},{"type":"measure-panel","change":4,"purpose":"opening"}]',
		'expanded-input-changed/collapsed': 'closed+proposal | {} | []',
		'expanded-input-changed/unbound': 'closed+proposal | {} | []',
		'trigger-pressed': 'closed+proposal | {} | []',
		'trigger-pressed/disabled': 'closed+proposal | {} | []',
		'trigger-pressed/trigger-disabled': 'closed+proposal | {} | []',
		'program-toggle': 'closed+proposal | {} | []',
		'program-toggle/disabled': 'closed+proposal | {} | []',
		'trigger-toggle': 'closed+proposal | {} | []',
		'trigger-toggle/disabled': 'closed+proposal | {} | []',
		'trigger-toggle/trigger-disabled': 'closed+proposal | {} | []',
		'match-found': 'closed+proposal | {} | []',
		'match-found/disabled': 'closed+proposal | {} | []',
		'change-cancelled': 'closed | {"proposal":{"kind":"none"}} | []',
		'change-cancelled/stale': 'closed+proposal | {} | []',
		'change-announced':
			'opening+queued | {"change":4,"proposal":{"kind":"none"},"presence":{"kind":"attached","presence":"r","keepMounted":false,"view":"queued"},"kind":"opening","instant":false} | [{"type":"queue-mount","presence":"r"},{"type":"emit-change","expanded":true,"reason":"trigger-press","source":"click"},{"type":"measure-panel","change":4,"purpose":"opening"}]',
		'change-announced/controlled':
			'closed | {"proposal":{"kind":"none"}} | [{"type":"emit-change","expanded":true,"reason":"trigger-press","source":"click"}]',
		'change-announced/stale': 'closed+proposal | {} | []',
		'panel-attached':
			'closed+proposal | {"panel":{"kind":"attached","panel":"q","id":"custom","hiddenUntilFound":false,"others":[]}} | []',
		'panel-attached/hidden-until-found':
			'closed~found+proposal+queued | {"panel":{"kind":"attached","panel":"q","id":null,"hiddenUntilFound":true,"others":[]},"presence":{"kind":"attached","presence":"r","keepMounted":false,"view":"queued"}} | [{"type":"queue-mount","presence":"r"},{"type":"warn-kept-mounted"}]',
		'panel-attached/second':
			'closed+proposal | {"panel":{"kind":"attached","panel":"p","id":null,"hiddenUntilFound":false,"others":[{"panel":"q","id":"custom","hiddenUntilFound":false}]}} | [{"type":"report-second-panel","attached":"p","rejected":"q"}]',
		'panel-attached/again':
			'closed+proposal | {"panel":{"kind":"attached","panel":"p","id":"custom","hiddenUntilFound":false,"others":[]}} | []',
		'panel-input-changed':
			'closed+proposal | {"panel":{"kind":"attached","panel":"p","id":"renamed","hiddenUntilFound":false,"others":[]}} | []',
		'panel-input-changed/hidden-until-found':
			'closed~found+proposal+queued | {"panel":{"kind":"attached","panel":"p","id":null,"hiddenUntilFound":true,"others":[]},"presence":{"kind":"attached","presence":"r","keepMounted":false,"view":"queued"}} | [{"type":"queue-mount","presence":"r"},{"type":"warn-kept-mounted"}]',
		'panel-input-changed/other': 'closed+proposal | {} | []',
		'panel-detached': 'closed+proposal | {"panel":{"kind":"detached"}} | []',
		'panel-detached/other': 'closed+proposal | {} | []',
		'animation-suppressed': 'closed+proposal | {} | []',
		'animation-suppressed/other': 'closed+proposal | {} | []',
		'presence-attached':
			'closed+proposal | {"presence":{"kind":"attached","presence":"s","keepMounted":false,"view":"absent"}} | []',
		'presence-attached/keep-mounted':
			'closed+proposal+queued | {"presence":{"kind":"attached","presence":"s","keepMounted":true,"view":"queued"}} | [{"type":"queue-mount","presence":"s"}]',
		'presence-input-changed':
			'closed+proposal+queued | {"presence":{"kind":"attached","presence":"r","keepMounted":true,"view":"queued"}} | [{"type":"queue-mount","presence":"r"}]',
		'presence-input-changed/same': 'closed+proposal | {} | []',
		'presence-input-changed/other': 'closed+proposal | {} | []',
		'presence-detached': 'closed+proposal | {"presence":{"kind":"none"}} | []',
		'presence-detached/other': 'closed+proposal | {} | []',
		'mount-due': 'closed+proposal | {} | []',
		'mount-due/other': 'closed+proposal | {} | []',
		'unmount-due': 'closed+proposal | {} | []',
		'unmount-due/other': 'closed+proposal | {} | []',
		'panel-measured': 'closed+proposal | {} | []',
		'panel-measured/animation': 'closed+proposal | {} | []',
		'panel-measured/none': 'closed+proposal | {} | []',
		'panel-measured/empty': 'closed+proposal | {} | []',
		'panel-measured/held':
			'closed+proposal | {} | [{"type":"restore-styles","panel":"p","styles":[{"property":"justify-content","value":"center","priority":""},{"property":"transition-duration","value":"123ms","priority":""}]}]',
		'panel-measured/stale': 'closed+proposal | {} | []',
		'panel-missing': 'closed+proposal | {} | []',
		'panel-missing/stale': 'closed+proposal | {} | []',
		'wait-ended/opening-frame': 'closed+proposal | {} | []',
		'wait-ended/entered': 'closed+proposal | {} | []',
		'wait-ended/closing-frame': 'closed+proposal | {} | []',
		'wait-ended/ending-frame': 'closed+proposal | {} | []',
		'wait-ended/exited': 'closed+proposal | {} | []',
		'wait-ended/reveal-decision': 'closed+proposal | {} | []',
		'wait-ended/reveal-revert': 'closed+proposal | {} | []',
		'wait-ended/stale': 'closed+proposal | {} | []',
		'content-changed': 'closed+proposal | {} | []',
		'content-changed/other': 'closed+proposal | {} | []',
		'match-found/other': 'closed+proposal | {} | []',
		'wait-interrupted': 'closed+proposal | {} | []',
		'wait-interrupted/entered': 'closed+proposal | {} | []',
		'wait-interrupted/stale': 'closed+proposal | {} | []',
		'natural-measured': 'closed+proposal | {} | []',
		'natural-measured/other': 'closed+proposal | {} | []',
		'natural-unavailable': 'closed+proposal | {} | []',
		destroyed: 'destroyed | {"kind":"destroyed"} | []',
	},
	'closed~found': {
		initialized:
			'open/suppressed~found | {"kind":"open","mountAnimation":"suppressed","held":[]} | [{"type":"suppress-animation","panel":"p"}]',
		'initialized/collapsed': 'closed~found | {} | []',
		'expanded-input-changed':
			'opening~found | {"change":4,"kind":"opening","instant":false} | [{"type":"measure-panel","change":4,"purpose":"opening"}]',
		'expanded-input-changed/collapsed': 'closed~found | {} | []',
		'expanded-input-changed/unbound': 'closed~found | {} | []',
		'trigger-pressed':
			'closed~found+proposal | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":true,"reason":"trigger-press","origin":"press","source":"click"}} | [{"type":"announce-change","proposal":5,"expanded":true,"reason":"trigger-press","source":"click"}]',
		'trigger-pressed/disabled': 'closed~found | {} | []',
		'trigger-pressed/trigger-disabled': 'closed~found | {} | []',
		'program-toggle':
			'closed~found+proposal | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":true,"reason":"none","origin":"press","source":"code"}} | [{"type":"announce-change","proposal":5,"expanded":true,"reason":"none","source":"code"}]',
		'program-toggle/disabled': 'closed~found | {} | []',
		'trigger-toggle':
			'closed~found+proposal | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":true,"reason":"none","origin":"press","source":"code"}} | [{"type":"announce-change","proposal":5,"expanded":true,"reason":"none","source":"code"}]',
		'trigger-toggle/disabled': 'closed~found | {} | []',
		'trigger-toggle/trigger-disabled': 'closed~found | {} | []',
		'match-found':
			'closed~found+proposal | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":true,"reason":"none","origin":"match","source":"beforematch"}} | [{"type":"announce-change","proposal":5,"expanded":true,"reason":"none","source":"beforematch"}]',
		'match-found/disabled':
			'closed/deciding~found | {"change":4,"reveal":{"kind":"deciding","skipsMotion":false,"startingStyle":"kept"}} | [{"type":"await-delay","wait":{"kind":"reveal-decision","change":4},"delay":0}]',
		'change-cancelled': 'closed~found | {} | []',
		'change-cancelled/stale': 'closed~found | {} | []',
		'change-announced': 'closed~found | {} | []',
		'change-announced/controlled': 'closed~found | {} | []',
		'change-announced/stale': 'closed~found | {} | []',
		'panel-attached':
			'closed+removing | {"panel":{"kind":"attached","panel":"q","id":"custom","hiddenUntilFound":false,"others":[]},"presence":{"kind":"attached","presence":"r","keepMounted":false,"view":"removing"}} | [{"type":"queue-unmount","presence":"r"}]',
		'panel-attached/hidden-until-found':
			'closed~found | {"panel":{"kind":"attached","panel":"q","id":null,"hiddenUntilFound":true,"others":[]}} | [{"type":"warn-kept-mounted"}]',
		'panel-attached/second':
			'closed~found | {"panel":{"kind":"attached","panel":"p","id":null,"hiddenUntilFound":true,"others":[{"panel":"q","id":"custom","hiddenUntilFound":false}]}} | [{"type":"report-second-panel","attached":"p","rejected":"q"}]',
		'panel-attached/again':
			'closed+removing | {"panel":{"kind":"attached","panel":"p","id":"custom","hiddenUntilFound":false,"others":[]},"presence":{"kind":"attached","presence":"r","keepMounted":false,"view":"removing"}} | [{"type":"queue-unmount","presence":"r"}]',
		'panel-input-changed':
			'closed+removing | {"panel":{"kind":"attached","panel":"p","id":"renamed","hiddenUntilFound":false,"others":[]},"presence":{"kind":"attached","presence":"r","keepMounted":false,"view":"removing"}} | [{"type":"queue-unmount","presence":"r"}]',
		'panel-input-changed/hidden-until-found': 'closed~found | {} | []',
		'panel-input-changed/other': 'closed~found | {} | []',
		'panel-detached':
			'closed+removing | {"panel":{"kind":"detached"},"presence":{"kind":"attached","presence":"r","keepMounted":false,"view":"removing"}} | [{"type":"queue-unmount","presence":"r"}]',
		'panel-detached/other': 'closed~found | {} | []',
		'animation-suppressed': 'closed~found | {} | []',
		'animation-suppressed/other': 'closed~found | {} | []',
		'presence-attached':
			'closed~found+queued | {"presence":{"kind":"attached","presence":"s","keepMounted":false,"view":"queued"}} | [{"type":"queue-mount","presence":"s"}]',
		'presence-attached/keep-mounted':
			'closed~found+queued | {"presence":{"kind":"attached","presence":"s","keepMounted":true,"view":"queued"}} | [{"type":"queue-mount","presence":"s"}]',
		'presence-input-changed':
			'closed~found | {"presence":{"kind":"attached","presence":"r","keepMounted":true,"view":"created"}} | []',
		'presence-input-changed/same': 'closed~found | {} | []',
		'presence-input-changed/other': 'closed~found | {} | []',
		'presence-detached': 'closed~found | {"presence":{"kind":"none"}} | []',
		'presence-detached/other': 'closed~found | {} | []',
		'mount-due': 'closed~found | {} | []',
		'mount-due/other': 'closed~found | {} | []',
		'unmount-due': 'closed~found | {} | []',
		'unmount-due/other': 'closed~found | {} | []',
		'panel-measured': 'closed~found | {} | []',
		'panel-measured/animation': 'closed~found | {} | []',
		'panel-measured/none': 'closed~found | {} | []',
		'panel-measured/empty': 'closed~found | {} | []',
		'panel-measured/held':
			'closed~found | {} | [{"type":"restore-styles","panel":"p","styles":[{"property":"justify-content","value":"center","priority":""},{"property":"transition-duration","value":"123ms","priority":""}]}]',
		'panel-measured/stale': 'closed~found | {} | []',
		'panel-missing': 'closed~found | {} | []',
		'panel-missing/stale': 'closed~found | {} | []',
		'wait-ended/opening-frame': 'closed~found | {} | []',
		'wait-ended/entered': 'closed~found | {} | []',
		'wait-ended/closing-frame': 'closed~found | {} | []',
		'wait-ended/ending-frame': 'closed~found | {} | []',
		'wait-ended/exited': 'closed~found | {} | []',
		'wait-ended/reveal-decision': 'closed~found | {} | []',
		'wait-ended/reveal-revert': 'closed~found | {} | []',
		'wait-ended/stale': 'closed~found | {} | []',
		'content-changed': 'closed~found | {} | []',
		'content-changed/other': 'closed~found | {} | []',
		'match-found/other': 'closed~found | {} | []',
		'wait-interrupted': 'closed~found | {} | []',
		'wait-interrupted/entered': 'closed~found | {} | []',
		'wait-interrupted/stale': 'closed~found | {} | []',
		'natural-measured': 'closed~found | {} | []',
		'natural-measured/other': 'closed~found | {} | []',
		'natural-unavailable': 'closed~found | {} | []',
		destroyed: 'destroyed | {"kind":"destroyed"} | []',
	},
	'closed~found+proposal': {
		initialized:
			'open/suppressed~found+proposal | {"kind":"open","mountAnimation":"suppressed","held":[]} | [{"type":"suppress-animation","panel":"p"}]',
		'initialized/collapsed': 'closed~found+proposal | {} | []',
		'expanded-input-changed':
			'opening~found+proposal | {"change":4,"kind":"opening","instant":false} | [{"type":"measure-panel","change":4,"purpose":"opening"}]',
		'expanded-input-changed/collapsed': 'closed~found+proposal | {} | []',
		'expanded-input-changed/unbound': 'closed~found+proposal | {} | []',
		'trigger-pressed': 'closed~found+proposal | {} | []',
		'trigger-pressed/disabled': 'closed~found+proposal | {} | []',
		'trigger-pressed/trigger-disabled': 'closed~found+proposal | {} | []',
		'program-toggle': 'closed~found+proposal | {} | []',
		'program-toggle/disabled': 'closed~found+proposal | {} | []',
		'trigger-toggle': 'closed~found+proposal | {} | []',
		'trigger-toggle/disabled': 'closed~found+proposal | {} | []',
		'trigger-toggle/trigger-disabled': 'closed~found+proposal | {} | []',
		'match-found': 'closed~found+proposal | {} | []',
		'match-found/disabled': 'closed~found+proposal | {} | []',
		'change-cancelled':
			'closed/deciding~found | {"change":4,"proposal":{"kind":"none"},"reveal":{"kind":"deciding","skipsMotion":false,"startingStyle":"kept"}} | [{"type":"await-delay","wait":{"kind":"reveal-decision","change":4},"delay":0}]',
		'change-cancelled/stale': 'closed~found+proposal | {} | []',
		'change-announced':
			'opening/instant~found | {"change":4,"proposal":{"kind":"none"},"kind":"opening","instant":true} | [{"type":"emit-change","expanded":true,"reason":"none","source":"click"},{"type":"reveal-panel","panel":"p"},{"type":"measure-panel","change":4,"purpose":"revealing"}]',
		'change-announced/controlled':
			'closed/deciding~found | {"change":4,"proposal":{"kind":"none"},"reveal":{"kind":"deciding","skipsMotion":true,"startingStyle":"dropped"}} | [{"type":"emit-change","expanded":true,"reason":"none","source":"click"},{"type":"reveal-panel","panel":"p"},{"type":"await-delay","wait":{"kind":"reveal-decision","change":4},"delay":0}]',
		'change-announced/stale': 'closed~found+proposal | {} | []',
		'panel-attached':
			'closed+proposal+removing | {"panel":{"kind":"attached","panel":"q","id":"custom","hiddenUntilFound":false,"others":[]},"presence":{"kind":"attached","presence":"r","keepMounted":false,"view":"removing"}} | [{"type":"queue-unmount","presence":"r"}]',
		'panel-attached/hidden-until-found':
			'closed~found+proposal | {"panel":{"kind":"attached","panel":"q","id":null,"hiddenUntilFound":true,"others":[]}} | [{"type":"warn-kept-mounted"}]',
		'panel-attached/second':
			'closed~found+proposal | {"panel":{"kind":"attached","panel":"p","id":null,"hiddenUntilFound":true,"others":[{"panel":"q","id":"custom","hiddenUntilFound":false}]}} | [{"type":"report-second-panel","attached":"p","rejected":"q"}]',
		'panel-attached/again':
			'closed+proposal+removing | {"panel":{"kind":"attached","panel":"p","id":"custom","hiddenUntilFound":false,"others":[]},"presence":{"kind":"attached","presence":"r","keepMounted":false,"view":"removing"}} | [{"type":"queue-unmount","presence":"r"}]',
		'panel-input-changed':
			'closed+proposal+removing | {"panel":{"kind":"attached","panel":"p","id":"renamed","hiddenUntilFound":false,"others":[]},"presence":{"kind":"attached","presence":"r","keepMounted":false,"view":"removing"}} | [{"type":"queue-unmount","presence":"r"}]',
		'panel-input-changed/hidden-until-found': 'closed~found+proposal | {} | []',
		'panel-input-changed/other': 'closed~found+proposal | {} | []',
		'panel-detached':
			'closed+proposal+removing | {"panel":{"kind":"detached"},"presence":{"kind":"attached","presence":"r","keepMounted":false,"view":"removing"}} | [{"type":"queue-unmount","presence":"r"}]',
		'panel-detached/other': 'closed~found+proposal | {} | []',
		'animation-suppressed': 'closed~found+proposal | {} | []',
		'animation-suppressed/other': 'closed~found+proposal | {} | []',
		'presence-attached':
			'closed~found+proposal+queued | {"presence":{"kind":"attached","presence":"s","keepMounted":false,"view":"queued"}} | [{"type":"queue-mount","presence":"s"}]',
		'presence-attached/keep-mounted':
			'closed~found+proposal+queued | {"presence":{"kind":"attached","presence":"s","keepMounted":true,"view":"queued"}} | [{"type":"queue-mount","presence":"s"}]',
		'presence-input-changed':
			'closed~found+proposal | {"presence":{"kind":"attached","presence":"r","keepMounted":true,"view":"created"}} | []',
		'presence-input-changed/same': 'closed~found+proposal | {} | []',
		'presence-input-changed/other': 'closed~found+proposal | {} | []',
		'presence-detached': 'closed~found+proposal | {"presence":{"kind":"none"}} | []',
		'presence-detached/other': 'closed~found+proposal | {} | []',
		'mount-due': 'closed~found+proposal | {} | []',
		'mount-due/other': 'closed~found+proposal | {} | []',
		'unmount-due': 'closed~found+proposal | {} | []',
		'unmount-due/other': 'closed~found+proposal | {} | []',
		'panel-measured': 'closed~found+proposal | {} | []',
		'panel-measured/animation': 'closed~found+proposal | {} | []',
		'panel-measured/none': 'closed~found+proposal | {} | []',
		'panel-measured/empty': 'closed~found+proposal | {} | []',
		'panel-measured/held':
			'closed~found+proposal | {} | [{"type":"restore-styles","panel":"p","styles":[{"property":"justify-content","value":"center","priority":""},{"property":"transition-duration","value":"123ms","priority":""}]}]',
		'panel-measured/stale': 'closed~found+proposal | {} | []',
		'panel-missing': 'closed~found+proposal | {} | []',
		'panel-missing/stale': 'closed~found+proposal | {} | []',
		'wait-ended/opening-frame': 'closed~found+proposal | {} | []',
		'wait-ended/entered': 'closed~found+proposal | {} | []',
		'wait-ended/closing-frame': 'closed~found+proposal | {} | []',
		'wait-ended/ending-frame': 'closed~found+proposal | {} | []',
		'wait-ended/exited': 'closed~found+proposal | {} | []',
		'wait-ended/reveal-decision': 'closed~found+proposal | {} | []',
		'wait-ended/reveal-revert': 'closed~found+proposal | {} | []',
		'wait-ended/stale': 'closed~found+proposal | {} | []',
		'content-changed': 'closed~found+proposal | {} | []',
		'content-changed/other': 'closed~found+proposal | {} | []',
		'match-found/other': 'closed~found+proposal | {} | []',
		'wait-interrupted': 'closed~found+proposal | {} | []',
		'wait-interrupted/entered': 'closed~found+proposal | {} | []',
		'wait-interrupted/stale': 'closed~found+proposal | {} | []',
		'natural-measured': 'closed~found+proposal | {} | []',
		'natural-measured/other': 'closed~found+proposal | {} | []',
		'natural-unavailable': 'closed~found+proposal | {} | []',
		destroyed: 'destroyed | {"kind":"destroyed"} | []',
	},
	'closed/deciding~found': {
		initialized:
			'open/suppressed~found | {"kind":"open","mountAnimation":"suppressed","held":[]} | [{"type":"suppress-animation","panel":"p"}]',
		'initialized/collapsed': 'closed/deciding~found | {} | []',
		'expanded-input-changed':
			'opening/instant~found | {"change":4,"kind":"opening","instant":true} | [{"type":"measure-panel","change":4,"purpose":"revealing"}]',
		'expanded-input-changed/collapsed': 'closed/deciding~found | {} | []',
		'expanded-input-changed/unbound': 'closed/deciding~found | {} | []',
		'trigger-pressed':
			'closed/deciding~found+proposal | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":true,"reason":"trigger-press","origin":"press","source":"click"}} | [{"type":"announce-change","proposal":5,"expanded":true,"reason":"trigger-press","source":"click"}]',
		'trigger-pressed/disabled': 'closed/deciding~found | {} | []',
		'trigger-pressed/trigger-disabled': 'closed/deciding~found | {} | []',
		'program-toggle':
			'closed/deciding~found+proposal | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":true,"reason":"none","origin":"press","source":"code"}} | [{"type":"announce-change","proposal":5,"expanded":true,"reason":"none","source":"code"}]',
		'program-toggle/disabled': 'closed/deciding~found | {} | []',
		'trigger-toggle':
			'closed/deciding~found+proposal | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":true,"reason":"none","origin":"press","source":"code"}} | [{"type":"announce-change","proposal":5,"expanded":true,"reason":"none","source":"code"}]',
		'trigger-toggle/disabled': 'closed/deciding~found | {} | []',
		'trigger-toggle/trigger-disabled': 'closed/deciding~found | {} | []',
		'match-found': 'closed/deciding~found | {} | []',
		'match-found/disabled': 'closed/deciding~found | {} | []',
		'change-cancelled': 'closed/deciding~found | {} | []',
		'change-cancelled/stale': 'closed/deciding~found | {} | []',
		'change-announced': 'closed/deciding~found | {} | []',
		'change-announced/controlled': 'closed/deciding~found | {} | []',
		'change-announced/stale': 'closed/deciding~found | {} | []',
		'panel-attached':
			'closed/deciding+removing | {"panel":{"kind":"attached","panel":"q","id":"custom","hiddenUntilFound":false,"others":[]},"presence":{"kind":"attached","presence":"r","keepMounted":false,"view":"removing"}} | [{"type":"queue-unmount","presence":"r"}]',
		'panel-attached/hidden-until-found':
			'closed/deciding~found | {"panel":{"kind":"attached","panel":"q","id":null,"hiddenUntilFound":true,"others":[]}} | [{"type":"warn-kept-mounted"}]',
		'panel-attached/second':
			'closed/deciding~found | {"panel":{"kind":"attached","panel":"p","id":null,"hiddenUntilFound":true,"others":[{"panel":"q","id":"custom","hiddenUntilFound":false}]}} | [{"type":"report-second-panel","attached":"p","rejected":"q"}]',
		'panel-attached/again':
			'closed/deciding+removing | {"panel":{"kind":"attached","panel":"p","id":"custom","hiddenUntilFound":false,"others":[]},"presence":{"kind":"attached","presence":"r","keepMounted":false,"view":"removing"}} | [{"type":"queue-unmount","presence":"r"}]',
		'panel-input-changed':
			'closed/deciding+removing | {"panel":{"kind":"attached","panel":"p","id":"renamed","hiddenUntilFound":false,"others":[]},"presence":{"kind":"attached","presence":"r","keepMounted":false,"view":"removing"}} | [{"type":"queue-unmount","presence":"r"}]',
		'panel-input-changed/hidden-until-found': 'closed/deciding~found | {} | []',
		'panel-input-changed/other': 'closed/deciding~found | {} | []',
		'panel-detached':
			'closed/deciding+removing | {"panel":{"kind":"detached"},"presence":{"kind":"attached","presence":"r","keepMounted":false,"view":"removing"}} | [{"type":"queue-unmount","presence":"r"}]',
		'panel-detached/other': 'closed/deciding~found | {} | []',
		'animation-suppressed': 'closed/deciding~found | {} | []',
		'animation-suppressed/other': 'closed/deciding~found | {} | []',
		'presence-attached':
			'closed/deciding~found+queued | {"presence":{"kind":"attached","presence":"s","keepMounted":false,"view":"queued"}} | [{"type":"queue-mount","presence":"s"}]',
		'presence-attached/keep-mounted':
			'closed/deciding~found+queued | {"presence":{"kind":"attached","presence":"s","keepMounted":true,"view":"queued"}} | [{"type":"queue-mount","presence":"s"}]',
		'presence-input-changed':
			'closed/deciding~found | {"presence":{"kind":"attached","presence":"r","keepMounted":true,"view":"created"}} | []',
		'presence-input-changed/same': 'closed/deciding~found | {} | []',
		'presence-input-changed/other': 'closed/deciding~found | {} | []',
		'presence-detached': 'closed/deciding~found | {"presence":{"kind":"none"}} | []',
		'presence-detached/other': 'closed/deciding~found | {} | []',
		'mount-due': 'closed/deciding~found | {} | []',
		'mount-due/other': 'closed/deciding~found | {} | []',
		'unmount-due': 'closed/deciding~found | {} | []',
		'unmount-due/other': 'closed/deciding~found | {} | []',
		'panel-measured': 'closed/deciding~found | {} | []',
		'panel-measured/animation': 'closed/deciding~found | {} | []',
		'panel-measured/none': 'closed/deciding~found | {} | []',
		'panel-measured/empty': 'closed/deciding~found | {} | []',
		'panel-measured/held':
			'closed/deciding~found | {} | [{"type":"restore-styles","panel":"p","styles":[{"property":"justify-content","value":"center","priority":""},{"property":"transition-duration","value":"123ms","priority":""}]}]',
		'panel-measured/stale': 'closed/deciding~found | {} | []',
		'panel-missing': 'closed/deciding~found | {} | []',
		'panel-missing/stale': 'closed/deciding~found | {} | []',
		'wait-ended/opening-frame': 'closed/deciding~found | {} | []',
		'wait-ended/entered': 'closed/deciding~found | {} | []',
		'wait-ended/closing-frame': 'closed/deciding~found | {} | []',
		'wait-ended/ending-frame': 'closed/deciding~found | {} | []',
		'wait-ended/exited': 'closed/deciding~found | {} | []',
		'wait-ended/reveal-decision':
			'closed/reverting~found | {"reveal":{"kind":"reverting","startingStyle":"dropped"}} | [{"type":"await-frame","wait":{"kind":"reveal-revert","change":3}}]',
		'wait-ended/reveal-revert': 'closed/deciding~found | {} | []',
		'wait-ended/stale': 'closed/deciding~found | {} | []',
		'content-changed': 'closed/deciding~found | {} | []',
		'content-changed/other': 'closed/deciding~found | {} | []',
		'match-found/other': 'closed/deciding~found | {} | []',
		'wait-interrupted': 'closed/deciding~found | {} | []',
		'wait-interrupted/entered': 'closed/deciding~found | {} | []',
		'wait-interrupted/stale': 'closed/deciding~found | {} | []',
		'natural-measured': 'closed/deciding~found | {} | []',
		'natural-measured/other': 'closed/deciding~found | {} | []',
		'natural-unavailable': 'closed/deciding~found | {} | []',
		destroyed: 'destroyed | {"kind":"destroyed"} | []',
	},
	'closed/reverting~found': {
		initialized:
			'open/suppressed~found | {"kind":"open","mountAnimation":"suppressed","held":[]} | [{"type":"suppress-animation","panel":"p"}]',
		'initialized/collapsed': 'closed/reverting~found | {} | []',
		'expanded-input-changed':
			'opening~found | {"change":4,"kind":"opening","instant":false} | [{"type":"measure-panel","change":4,"purpose":"opening"}]',
		'expanded-input-changed/collapsed': 'closed/reverting~found | {} | []',
		'expanded-input-changed/unbound': 'closed/reverting~found | {} | []',
		'trigger-pressed':
			'closed/reverting~found+proposal | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":true,"reason":"trigger-press","origin":"press","source":"click"}} | [{"type":"announce-change","proposal":5,"expanded":true,"reason":"trigger-press","source":"click"}]',
		'trigger-pressed/disabled': 'closed/reverting~found | {} | []',
		'trigger-pressed/trigger-disabled': 'closed/reverting~found | {} | []',
		'program-toggle':
			'closed/reverting~found+proposal | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":true,"reason":"none","origin":"press","source":"code"}} | [{"type":"announce-change","proposal":5,"expanded":true,"reason":"none","source":"code"}]',
		'program-toggle/disabled': 'closed/reverting~found | {} | []',
		'trigger-toggle':
			'closed/reverting~found+proposal | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":true,"reason":"none","origin":"press","source":"code"}} | [{"type":"announce-change","proposal":5,"expanded":true,"reason":"none","source":"code"}]',
		'trigger-toggle/disabled': 'closed/reverting~found | {} | []',
		'trigger-toggle/trigger-disabled': 'closed/reverting~found | {} | []',
		'match-found': 'closed/reverting~found | {} | []',
		'match-found/disabled': 'closed/reverting~found | {} | []',
		'change-cancelled': 'closed/reverting~found | {} | []',
		'change-cancelled/stale': 'closed/reverting~found | {} | []',
		'change-announced': 'closed/reverting~found | {} | []',
		'change-announced/controlled': 'closed/reverting~found | {} | []',
		'change-announced/stale': 'closed/reverting~found | {} | []',
		'panel-attached':
			'closed/reverting+removing | {"panel":{"kind":"attached","panel":"q","id":"custom","hiddenUntilFound":false,"others":[]},"presence":{"kind":"attached","presence":"r","keepMounted":false,"view":"removing"}} | [{"type":"queue-unmount","presence":"r"}]',
		'panel-attached/hidden-until-found':
			'closed/reverting~found | {"panel":{"kind":"attached","panel":"q","id":null,"hiddenUntilFound":true,"others":[]}} | [{"type":"warn-kept-mounted"}]',
		'panel-attached/second':
			'closed/reverting~found | {"panel":{"kind":"attached","panel":"p","id":null,"hiddenUntilFound":true,"others":[{"panel":"q","id":"custom","hiddenUntilFound":false}]}} | [{"type":"report-second-panel","attached":"p","rejected":"q"}]',
		'panel-attached/again':
			'closed/reverting+removing | {"panel":{"kind":"attached","panel":"p","id":"custom","hiddenUntilFound":false,"others":[]},"presence":{"kind":"attached","presence":"r","keepMounted":false,"view":"removing"}} | [{"type":"queue-unmount","presence":"r"}]',
		'panel-input-changed':
			'closed/reverting+removing | {"panel":{"kind":"attached","panel":"p","id":"renamed","hiddenUntilFound":false,"others":[]},"presence":{"kind":"attached","presence":"r","keepMounted":false,"view":"removing"}} | [{"type":"queue-unmount","presence":"r"}]',
		'panel-input-changed/hidden-until-found': 'closed/reverting~found | {} | []',
		'panel-input-changed/other': 'closed/reverting~found | {} | []',
		'panel-detached':
			'closed/reverting+removing | {"panel":{"kind":"detached"},"presence":{"kind":"attached","presence":"r","keepMounted":false,"view":"removing"}} | [{"type":"queue-unmount","presence":"r"}]',
		'panel-detached/other': 'closed/reverting~found | {} | []',
		'animation-suppressed': 'closed/reverting~found | {} | []',
		'animation-suppressed/other': 'closed/reverting~found | {} | []',
		'presence-attached':
			'closed/reverting~found+queued | {"presence":{"kind":"attached","presence":"s","keepMounted":false,"view":"queued"}} | [{"type":"queue-mount","presence":"s"}]',
		'presence-attached/keep-mounted':
			'closed/reverting~found+queued | {"presence":{"kind":"attached","presence":"s","keepMounted":true,"view":"queued"}} | [{"type":"queue-mount","presence":"s"}]',
		'presence-input-changed':
			'closed/reverting~found | {"presence":{"kind":"attached","presence":"r","keepMounted":true,"view":"created"}} | []',
		'presence-input-changed/same': 'closed/reverting~found | {} | []',
		'presence-input-changed/other': 'closed/reverting~found | {} | []',
		'presence-detached': 'closed/reverting~found | {"presence":{"kind":"none"}} | []',
		'presence-detached/other': 'closed/reverting~found | {} | []',
		'mount-due': 'closed/reverting~found | {} | []',
		'mount-due/other': 'closed/reverting~found | {} | []',
		'unmount-due': 'closed/reverting~found | {} | []',
		'unmount-due/other': 'closed/reverting~found | {} | []',
		'panel-measured': 'closed/reverting~found | {} | []',
		'panel-measured/animation': 'closed/reverting~found | {} | []',
		'panel-measured/none': 'closed/reverting~found | {} | []',
		'panel-measured/empty': 'closed/reverting~found | {} | []',
		'panel-measured/held':
			'closed/reverting~found | {} | [{"type":"restore-styles","panel":"p","styles":[{"property":"justify-content","value":"center","priority":""},{"property":"transition-duration","value":"123ms","priority":""}]}]',
		'panel-measured/stale': 'closed/reverting~found | {} | []',
		'panel-missing': 'closed/reverting~found | {} | []',
		'panel-missing/stale': 'closed/reverting~found | {} | []',
		'wait-ended/opening-frame': 'closed/reverting~found | {} | []',
		'wait-ended/entered': 'closed/reverting~found | {} | []',
		'wait-ended/closing-frame': 'closed/reverting~found | {} | []',
		'wait-ended/ending-frame': 'closed/reverting~found | {} | []',
		'wait-ended/exited': 'closed/reverting~found | {} | []',
		'wait-ended/reveal-decision': 'closed/reverting~found | {} | []',
		'wait-ended/reveal-revert':
			'closed~found | {"reveal":{"kind":"none"}} | [{"type":"rehide-panel","panel":"p","startingStyle":true}]',
		'wait-ended/stale': 'closed/reverting~found | {} | []',
		'content-changed': 'closed/reverting~found | {} | []',
		'content-changed/other': 'closed/reverting~found | {} | []',
		'match-found/other': 'closed/reverting~found | {} | []',
		'wait-interrupted': 'closed/reverting~found | {} | []',
		'wait-interrupted/entered': 'closed/reverting~found | {} | []',
		'wait-interrupted/stale': 'closed/reverting~found | {} | []',
		'natural-measured': 'closed/reverting~found | {} | []',
		'natural-measured/other': 'closed/reverting~found | {} | []',
		'natural-unavailable': 'closed/reverting~found | {} | []',
		destroyed: 'destroyed | {"kind":"destroyed"} | []',
	},
	'closed~found+queued': {
		initialized:
			'open/suppressed~found+queued | {"kind":"open","mountAnimation":"suppressed","held":[]} | [{"type":"suppress-animation","panel":"p"}]',
		'initialized/collapsed': 'closed~found+queued | {} | []',
		'expanded-input-changed':
			'opening~found+queued | {"change":4,"kind":"opening","instant":false} | [{"type":"measure-panel","change":4,"purpose":"opening"}]',
		'expanded-input-changed/collapsed': 'closed~found+queued | {} | []',
		'expanded-input-changed/unbound': 'closed~found+queued | {} | []',
		'trigger-pressed':
			'closed~found+proposal+queued | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":true,"reason":"trigger-press","origin":"press","source":"click"}} | [{"type":"announce-change","proposal":5,"expanded":true,"reason":"trigger-press","source":"click"}]',
		'trigger-pressed/disabled': 'closed~found+queued | {} | []',
		'trigger-pressed/trigger-disabled': 'closed~found+queued | {} | []',
		'program-toggle':
			'closed~found+proposal+queued | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":true,"reason":"none","origin":"press","source":"code"}} | [{"type":"announce-change","proposal":5,"expanded":true,"reason":"none","source":"code"}]',
		'program-toggle/disabled': 'closed~found+queued | {} | []',
		'trigger-toggle':
			'closed~found+proposal+queued | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":true,"reason":"none","origin":"press","source":"code"}} | [{"type":"announce-change","proposal":5,"expanded":true,"reason":"none","source":"code"}]',
		'trigger-toggle/disabled': 'closed~found+queued | {} | []',
		'trigger-toggle/trigger-disabled': 'closed~found+queued | {} | []',
		'match-found':
			'closed~found+proposal+queued | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":true,"reason":"none","origin":"match","source":"beforematch"}} | [{"type":"announce-change","proposal":5,"expanded":true,"reason":"none","source":"beforematch"}]',
		'match-found/disabled':
			'closed/deciding~found+queued | {"change":4,"reveal":{"kind":"deciding","skipsMotion":false,"startingStyle":"kept"}} | [{"type":"await-delay","wait":{"kind":"reveal-decision","change":4},"delay":0}]',
		'change-cancelled': 'closed~found+queued | {} | []',
		'change-cancelled/stale': 'closed~found+queued | {} | []',
		'change-announced': 'closed~found+queued | {} | []',
		'change-announced/controlled': 'closed~found+queued | {} | []',
		'change-announced/stale': 'closed~found+queued | {} | []',
		'panel-attached':
			'closed | {"panel":{"kind":"attached","panel":"q","id":"custom","hiddenUntilFound":false,"others":[]},"presence":{"kind":"attached","presence":"r","keepMounted":false,"view":"absent"}} | []',
		'panel-attached/hidden-until-found':
			'closed~found+queued | {"panel":{"kind":"attached","panel":"q","id":null,"hiddenUntilFound":true,"others":[]}} | [{"type":"warn-kept-mounted"}]',
		'panel-attached/second':
			'closed~found+queued | {"panel":{"kind":"attached","panel":"p","id":null,"hiddenUntilFound":true,"others":[{"panel":"q","id":"custom","hiddenUntilFound":false}]}} | [{"type":"report-second-panel","attached":"p","rejected":"q"}]',
		'panel-attached/again':
			'closed | {"panel":{"kind":"attached","panel":"p","id":"custom","hiddenUntilFound":false,"others":[]},"presence":{"kind":"attached","presence":"r","keepMounted":false,"view":"absent"}} | []',
		'panel-input-changed':
			'closed | {"panel":{"kind":"attached","panel":"p","id":"renamed","hiddenUntilFound":false,"others":[]},"presence":{"kind":"attached","presence":"r","keepMounted":false,"view":"absent"}} | []',
		'panel-input-changed/hidden-until-found': 'closed~found+queued | {} | []',
		'panel-input-changed/other': 'closed~found+queued | {} | []',
		'panel-detached':
			'closed | {"panel":{"kind":"detached"},"presence":{"kind":"attached","presence":"r","keepMounted":false,"view":"absent"}} | []',
		'panel-detached/other': 'closed~found+queued | {} | []',
		'animation-suppressed': 'closed~found+queued | {} | []',
		'animation-suppressed/other': 'closed~found+queued | {} | []',
		'presence-attached':
			'closed~found+queued | {"presence":{"kind":"attached","presence":"s","keepMounted":false,"view":"queued"}} | [{"type":"queue-mount","presence":"s"}]',
		'presence-attached/keep-mounted':
			'closed~found+queued | {"presence":{"kind":"attached","presence":"s","keepMounted":true,"view":"queued"}} | [{"type":"queue-mount","presence":"s"}]',
		'presence-input-changed':
			'closed~found+queued | {"presence":{"kind":"attached","presence":"r","keepMounted":true,"view":"queued"}} | []',
		'presence-input-changed/same': 'closed~found+queued | {} | []',
		'presence-input-changed/other': 'closed~found+queued | {} | []',
		'presence-detached': 'closed~found | {"presence":{"kind":"none"}} | []',
		'presence-detached/other': 'closed~found+queued | {} | []',
		'mount-due':
			'closed~found | {"presence":{"kind":"attached","presence":"r","keepMounted":false,"view":"created"}} | [{"type":"mount-panel","presence":"r"}]',
		'mount-due/other': 'closed~found+queued | {} | []',
		'unmount-due': 'closed~found+queued | {} | []',
		'unmount-due/other': 'closed~found+queued | {} | []',
		'panel-measured': 'closed~found+queued | {} | []',
		'panel-measured/animation': 'closed~found+queued | {} | []',
		'panel-measured/none': 'closed~found+queued | {} | []',
		'panel-measured/empty': 'closed~found+queued | {} | []',
		'panel-measured/held':
			'closed~found+queued | {} | [{"type":"restore-styles","panel":"p","styles":[{"property":"justify-content","value":"center","priority":""},{"property":"transition-duration","value":"123ms","priority":""}]}]',
		'panel-measured/stale': 'closed~found+queued | {} | []',
		'panel-missing': 'closed~found+queued | {} | []',
		'panel-missing/stale': 'closed~found+queued | {} | []',
		'wait-ended/opening-frame': 'closed~found+queued | {} | []',
		'wait-ended/entered': 'closed~found+queued | {} | []',
		'wait-ended/closing-frame': 'closed~found+queued | {} | []',
		'wait-ended/ending-frame': 'closed~found+queued | {} | []',
		'wait-ended/exited': 'closed~found+queued | {} | []',
		'wait-ended/reveal-decision': 'closed~found+queued | {} | []',
		'wait-ended/reveal-revert': 'closed~found+queued | {} | []',
		'wait-ended/stale': 'closed~found+queued | {} | []',
		'content-changed': 'closed~found+queued | {} | []',
		'content-changed/other': 'closed~found+queued | {} | []',
		'match-found/other': 'closed~found+queued | {} | []',
		'wait-interrupted': 'closed~found+queued | {} | []',
		'wait-interrupted/entered': 'closed~found+queued | {} | []',
		'wait-interrupted/stale': 'closed~found+queued | {} | []',
		'natural-measured': 'closed~found+queued | {} | []',
		'natural-measured/other': 'closed~found+queued | {} | []',
		'natural-unavailable': 'closed~found+queued | {} | []',
		destroyed: 'destroyed | {"kind":"destroyed"} | []',
	},
	opening: {
		initialized: 'opening | {} | []',
		'initialized/collapsed': 'opening | {} | []',
		'expanded-input-changed': 'opening | {} | []',
		'expanded-input-changed/collapsed':
			'closing | {"change":4,"kind":"closing","extent":{"kind":"auto"},"starting":true} | [{"type":"measure-panel","change":4,"purpose":"closing"}]',
		'expanded-input-changed/unbound': 'opening | {} | []',
		'trigger-pressed':
			'opening+proposal | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":false,"reason":"trigger-press","origin":"press","source":"click"}} | [{"type":"announce-change","proposal":5,"expanded":false,"reason":"trigger-press","source":"click"}]',
		'trigger-pressed/disabled': 'opening | {} | []',
		'trigger-pressed/trigger-disabled': 'opening | {} | []',
		'program-toggle':
			'opening+proposal | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":false,"reason":"none","origin":"press","source":"code"}} | [{"type":"announce-change","proposal":5,"expanded":false,"reason":"none","source":"code"}]',
		'program-toggle/disabled': 'opening | {} | []',
		'trigger-toggle':
			'opening+proposal | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":false,"reason":"none","origin":"press","source":"code"}} | [{"type":"announce-change","proposal":5,"expanded":false,"reason":"none","source":"code"}]',
		'trigger-toggle/disabled': 'opening | {} | []',
		'trigger-toggle/trigger-disabled': 'opening | {} | []',
		'match-found': 'opening | {} | []',
		'match-found/disabled': 'opening | {} | []',
		'change-cancelled': 'opening | {} | []',
		'change-cancelled/stale': 'opening | {} | []',
		'change-announced': 'opening | {} | []',
		'change-announced/controlled': 'opening | {} | []',
		'change-announced/stale': 'opening | {} | []',
		'panel-attached':
			'opening | {"panel":{"kind":"attached","panel":"q","id":"custom","hiddenUntilFound":false,"others":[]}} | []',
		'panel-attached/hidden-until-found':
			'opening~found | {"panel":{"kind":"attached","panel":"q","id":null,"hiddenUntilFound":true,"others":[]}} | [{"type":"warn-kept-mounted"}]',
		'panel-attached/second':
			'opening | {"panel":{"kind":"attached","panel":"p","id":null,"hiddenUntilFound":false,"others":[{"panel":"q","id":"custom","hiddenUntilFound":false}]}} | [{"type":"report-second-panel","attached":"p","rejected":"q"}]',
		'panel-attached/again':
			'opening | {"panel":{"kind":"attached","panel":"p","id":"custom","hiddenUntilFound":false,"others":[]}} | []',
		'panel-input-changed':
			'opening | {"panel":{"kind":"attached","panel":"p","id":"renamed","hiddenUntilFound":false,"others":[]}} | []',
		'panel-input-changed/hidden-until-found':
			'opening~found | {"panel":{"kind":"attached","panel":"p","id":null,"hiddenUntilFound":true,"others":[]}} | [{"type":"warn-kept-mounted"}]',
		'panel-input-changed/other': 'opening | {} | []',
		'panel-detached': 'opening | {"panel":{"kind":"detached"}} | []',
		'panel-detached/other': 'opening | {} | []',
		'animation-suppressed': 'opening | {} | []',
		'animation-suppressed/other': 'opening | {} | []',
		'presence-attached':
			'opening+queued | {"presence":{"kind":"attached","presence":"s","keepMounted":false,"view":"queued"}} | [{"type":"queue-mount","presence":"s"}]',
		'presence-attached/keep-mounted':
			'opening+queued | {"presence":{"kind":"attached","presence":"s","keepMounted":true,"view":"queued"}} | [{"type":"queue-mount","presence":"s"}]',
		'presence-input-changed':
			'opening | {"presence":{"kind":"attached","presence":"r","keepMounted":true,"view":"created"}} | []',
		'presence-input-changed/same': 'opening | {} | []',
		'presence-input-changed/other': 'opening | {} | []',
		'presence-detached': 'opening | {"presence":{"kind":"none"}} | []',
		'presence-detached/other': 'opening | {} | []',
		'mount-due': 'opening | {} | []',
		'mount-due/other': 'opening | {} | []',
		'unmount-due': 'opening | {} | []',
		'unmount-due/other': 'opening | {} | []',
		'panel-measured':
			'entering | {"natural":{"kind":"measured","size":{"width":100,"height":40}},"kind":"entering","extent":{"kind":"measured","size":{"width":100,"height":40}},"held":[]} | [{"type":"await-frame","wait":{"kind":"opening-frame","change":3}}]',
		'panel-measured/animation':
			'entering | {"natural":{"kind":"measured","size":{"width":100,"height":40}},"kind":"entering","extent":{"kind":"measured","size":{"width":100,"height":40}},"held":[]} | [{"type":"await-frame","wait":{"kind":"opening-frame","change":3}}]',
		'panel-measured/none':
			'settling | {"natural":{"kind":"measured","size":{"width":100,"height":40}},"kind":"settling","extent":{"kind":"measured","size":{"width":100,"height":40}},"held":[]} | [{"type":"await-animations","wait":{"kind":"entered","change":3}}]',
		'panel-measured/empty':
			'entering | {"natural":{"kind":"measured","size":{"width":0,"height":0}},"kind":"entering","extent":{"kind":"measured","size":{"width":0,"height":0}},"held":[]} | [{"type":"await-frame","wait":{"kind":"opening-frame","change":3}}]',
		'panel-measured/held':
			'entering | {"natural":{"kind":"measured","size":{"width":100,"height":40}},"kind":"entering","extent":{"kind":"measured","size":{"width":100,"height":40}},"held":[{"property":"justify-content","value":"center","priority":""}]} | [{"type":"await-frame","wait":{"kind":"opening-frame","change":3}}]',
		'panel-measured/stale': 'opening | {} | []',
		'panel-missing':
			'entering | {"kind":"entering","extent":{"kind":"auto"},"held":[]} | [{"type":"await-frame","wait":{"kind":"opening-frame","change":3}}]',
		'panel-missing/stale': 'opening | {} | []',
		'wait-ended/opening-frame': 'opening | {} | []',
		'wait-ended/entered': 'opening | {} | []',
		'wait-ended/closing-frame': 'opening | {} | []',
		'wait-ended/ending-frame': 'opening | {} | []',
		'wait-ended/exited': 'opening | {} | []',
		'wait-ended/reveal-decision': 'opening | {} | []',
		'wait-ended/reveal-revert': 'opening | {} | []',
		'wait-ended/stale': 'opening | {} | []',
		'content-changed': 'opening | {} | []',
		'content-changed/other': 'opening | {} | []',
		'match-found/other': 'opening | {} | []',
		'wait-interrupted': 'opening | {} | []',
		'wait-interrupted/entered': 'opening | {} | []',
		'wait-interrupted/stale': 'opening | {} | []',
		'natural-measured': 'opening | {} | []',
		'natural-measured/other': 'opening | {} | []',
		'natural-unavailable': 'opening | {} | []',
		destroyed: 'destroyed | {"kind":"destroyed"} | []',
	},
	'opening+queued': {
		initialized: 'opening+queued | {} | []',
		'initialized/collapsed': 'opening+queued | {} | []',
		'expanded-input-changed': 'opening+queued | {} | []',
		'expanded-input-changed/collapsed':
			'closing+queued | {"change":4,"kind":"closing","extent":{"kind":"auto"},"starting":true} | [{"type":"measure-panel","change":4,"purpose":"closing"}]',
		'expanded-input-changed/unbound': 'opening+queued | {} | []',
		'trigger-pressed':
			'opening+proposal+queued | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":false,"reason":"trigger-press","origin":"press","source":"click"}} | [{"type":"announce-change","proposal":5,"expanded":false,"reason":"trigger-press","source":"click"}]',
		'trigger-pressed/disabled': 'opening+queued | {} | []',
		'trigger-pressed/trigger-disabled': 'opening+queued | {} | []',
		'program-toggle':
			'opening+proposal+queued | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":false,"reason":"none","origin":"press","source":"code"}} | [{"type":"announce-change","proposal":5,"expanded":false,"reason":"none","source":"code"}]',
		'program-toggle/disabled': 'opening+queued | {} | []',
		'trigger-toggle':
			'opening+proposal+queued | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":false,"reason":"none","origin":"press","source":"code"}} | [{"type":"announce-change","proposal":5,"expanded":false,"reason":"none","source":"code"}]',
		'trigger-toggle/disabled': 'opening+queued | {} | []',
		'trigger-toggle/trigger-disabled': 'opening+queued | {} | []',
		'match-found': 'opening+queued | {} | []',
		'match-found/disabled': 'opening+queued | {} | []',
		'change-cancelled': 'opening+queued | {} | []',
		'change-cancelled/stale': 'opening+queued | {} | []',
		'change-announced': 'opening+queued | {} | []',
		'change-announced/controlled': 'opening+queued | {} | []',
		'change-announced/stale': 'opening+queued | {} | []',
		'panel-attached':
			'opening+queued | {"panel":{"kind":"attached","panel":"q","id":"custom","hiddenUntilFound":false,"others":[]}} | []',
		'panel-attached/hidden-until-found':
			'opening~found+queued | {"panel":{"kind":"attached","panel":"q","id":null,"hiddenUntilFound":true,"others":[]}} | [{"type":"warn-kept-mounted"}]',
		'panel-attached/second':
			'opening+queued | {"panel":{"kind":"attached","panel":"p","id":null,"hiddenUntilFound":false,"others":[{"panel":"q","id":"custom","hiddenUntilFound":false}]}} | [{"type":"report-second-panel","attached":"p","rejected":"q"}]',
		'panel-attached/again':
			'opening+queued | {"panel":{"kind":"attached","panel":"p","id":"custom","hiddenUntilFound":false,"others":[]}} | []',
		'panel-input-changed':
			'opening+queued | {"panel":{"kind":"attached","panel":"p","id":"renamed","hiddenUntilFound":false,"others":[]}} | []',
		'panel-input-changed/hidden-until-found':
			'opening~found+queued | {"panel":{"kind":"attached","panel":"p","id":null,"hiddenUntilFound":true,"others":[]}} | [{"type":"warn-kept-mounted"}]',
		'panel-input-changed/other': 'opening+queued | {} | []',
		'panel-detached': 'opening+queued | {"panel":{"kind":"detached"}} | []',
		'panel-detached/other': 'opening+queued | {} | []',
		'animation-suppressed': 'opening+queued | {} | []',
		'animation-suppressed/other': 'opening+queued | {} | []',
		'presence-attached':
			'opening+queued | {"presence":{"kind":"attached","presence":"s","keepMounted":false,"view":"queued"}} | [{"type":"queue-mount","presence":"s"}]',
		'presence-attached/keep-mounted':
			'opening+queued | {"presence":{"kind":"attached","presence":"s","keepMounted":true,"view":"queued"}} | [{"type":"queue-mount","presence":"s"}]',
		'presence-input-changed':
			'opening+queued | {"presence":{"kind":"attached","presence":"r","keepMounted":true,"view":"queued"}} | []',
		'presence-input-changed/same': 'opening+queued | {} | []',
		'presence-input-changed/other': 'opening+queued | {} | []',
		'presence-detached': 'opening | {"presence":{"kind":"none"}} | []',
		'presence-detached/other': 'opening+queued | {} | []',
		'mount-due':
			'opening | {"presence":{"kind":"attached","presence":"r","keepMounted":false,"view":"created"}} | [{"type":"mount-panel","presence":"r"}]',
		'mount-due/other': 'opening+queued | {} | []',
		'unmount-due': 'opening+queued | {} | []',
		'unmount-due/other': 'opening+queued | {} | []',
		'panel-measured':
			'entering+queued | {"natural":{"kind":"measured","size":{"width":100,"height":40}},"kind":"entering","extent":{"kind":"measured","size":{"width":100,"height":40}},"held":[]} | [{"type":"await-frame","wait":{"kind":"opening-frame","change":3}}]',
		'panel-measured/animation':
			'entering+queued | {"natural":{"kind":"measured","size":{"width":100,"height":40}},"kind":"entering","extent":{"kind":"measured","size":{"width":100,"height":40}},"held":[]} | [{"type":"await-frame","wait":{"kind":"opening-frame","change":3}}]',
		'panel-measured/none':
			'settling+queued | {"natural":{"kind":"measured","size":{"width":100,"height":40}},"kind":"settling","extent":{"kind":"measured","size":{"width":100,"height":40}},"held":[]} | [{"type":"await-animations","wait":{"kind":"entered","change":3}}]',
		'panel-measured/empty':
			'entering+queued | {"natural":{"kind":"measured","size":{"width":0,"height":0}},"kind":"entering","extent":{"kind":"measured","size":{"width":0,"height":0}},"held":[]} | [{"type":"await-frame","wait":{"kind":"opening-frame","change":3}}]',
		'panel-measured/held':
			'entering+queued | {"natural":{"kind":"measured","size":{"width":100,"height":40}},"kind":"entering","extent":{"kind":"measured","size":{"width":100,"height":40}},"held":[{"property":"justify-content","value":"center","priority":""}]} | [{"type":"await-frame","wait":{"kind":"opening-frame","change":3}}]',
		'panel-measured/stale': 'opening+queued | {} | []',
		'panel-missing':
			'entering+queued | {"kind":"entering","extent":{"kind":"auto"},"held":[]} | [{"type":"await-frame","wait":{"kind":"opening-frame","change":3}}]',
		'panel-missing/stale': 'opening+queued | {} | []',
		'wait-ended/opening-frame': 'opening+queued | {} | []',
		'wait-ended/entered': 'opening+queued | {} | []',
		'wait-ended/closing-frame': 'opening+queued | {} | []',
		'wait-ended/ending-frame': 'opening+queued | {} | []',
		'wait-ended/exited': 'opening+queued | {} | []',
		'wait-ended/reveal-decision': 'opening+queued | {} | []',
		'wait-ended/reveal-revert': 'opening+queued | {} | []',
		'wait-ended/stale': 'opening+queued | {} | []',
		'content-changed': 'opening+queued | {} | []',
		'content-changed/other': 'opening+queued | {} | []',
		'match-found/other': 'opening+queued | {} | []',
		'wait-interrupted': 'opening+queued | {} | []',
		'wait-interrupted/entered': 'opening+queued | {} | []',
		'wait-interrupted/stale': 'opening+queued | {} | []',
		'natural-measured': 'opening+queued | {} | []',
		'natural-measured/other': 'opening+queued | {} | []',
		'natural-unavailable': 'opening+queued | {} | []',
		destroyed: 'destroyed | {"kind":"destroyed"} | []',
	},
	'opening/instant': {
		initialized: 'opening/instant | {} | []',
		'initialized/collapsed': 'opening/instant | {} | []',
		'expanded-input-changed': 'opening/instant | {} | []',
		'expanded-input-changed/collapsed':
			'closing | {"change":4,"kind":"closing","extent":{"kind":"auto"},"starting":false} | [{"type":"measure-panel","change":4,"purpose":"closing"}]',
		'expanded-input-changed/unbound': 'opening/instant | {} | []',
		'trigger-pressed':
			'opening/instant+proposal | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":false,"reason":"trigger-press","origin":"press","source":"click"}} | [{"type":"announce-change","proposal":5,"expanded":false,"reason":"trigger-press","source":"click"}]',
		'trigger-pressed/disabled': 'opening/instant | {} | []',
		'trigger-pressed/trigger-disabled': 'opening/instant | {} | []',
		'program-toggle':
			'opening/instant+proposal | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":false,"reason":"none","origin":"press","source":"code"}} | [{"type":"announce-change","proposal":5,"expanded":false,"reason":"none","source":"code"}]',
		'program-toggle/disabled': 'opening/instant | {} | []',
		'trigger-toggle':
			'opening/instant+proposal | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":false,"reason":"none","origin":"press","source":"code"}} | [{"type":"announce-change","proposal":5,"expanded":false,"reason":"none","source":"code"}]',
		'trigger-toggle/disabled': 'opening/instant | {} | []',
		'trigger-toggle/trigger-disabled': 'opening/instant | {} | []',
		'match-found': 'opening/instant | {} | []',
		'match-found/disabled': 'opening/instant | {} | []',
		'change-cancelled': 'opening/instant | {} | []',
		'change-cancelled/stale': 'opening/instant | {} | []',
		'change-announced': 'opening/instant | {} | []',
		'change-announced/controlled': 'opening/instant | {} | []',
		'change-announced/stale': 'opening/instant | {} | []',
		'panel-attached':
			'opening/instant | {"panel":{"kind":"attached","panel":"q","id":"custom","hiddenUntilFound":false,"others":[]}} | []',
		'panel-attached/hidden-until-found':
			'opening/instant~found | {"panel":{"kind":"attached","panel":"q","id":null,"hiddenUntilFound":true,"others":[]}} | [{"type":"warn-kept-mounted"}]',
		'panel-attached/second':
			'opening/instant | {"panel":{"kind":"attached","panel":"p","id":null,"hiddenUntilFound":false,"others":[{"panel":"q","id":"custom","hiddenUntilFound":false}]}} | [{"type":"report-second-panel","attached":"p","rejected":"q"}]',
		'panel-attached/again':
			'opening/instant | {"panel":{"kind":"attached","panel":"p","id":"custom","hiddenUntilFound":false,"others":[]}} | []',
		'panel-input-changed':
			'opening/instant | {"panel":{"kind":"attached","panel":"p","id":"renamed","hiddenUntilFound":false,"others":[]}} | []',
		'panel-input-changed/hidden-until-found':
			'opening/instant~found | {"panel":{"kind":"attached","panel":"p","id":null,"hiddenUntilFound":true,"others":[]}} | [{"type":"warn-kept-mounted"}]',
		'panel-input-changed/other': 'opening/instant | {} | []',
		'panel-detached': 'opening/instant | {"panel":{"kind":"detached"}} | []',
		'panel-detached/other': 'opening/instant | {} | []',
		'animation-suppressed': 'opening/instant | {} | []',
		'animation-suppressed/other': 'opening/instant | {} | []',
		'presence-attached':
			'opening/instant+queued | {"presence":{"kind":"attached","presence":"s","keepMounted":false,"view":"queued"}} | [{"type":"queue-mount","presence":"s"}]',
		'presence-attached/keep-mounted':
			'opening/instant+queued | {"presence":{"kind":"attached","presence":"s","keepMounted":true,"view":"queued"}} | [{"type":"queue-mount","presence":"s"}]',
		'presence-input-changed':
			'opening/instant | {"presence":{"kind":"attached","presence":"r","keepMounted":true,"view":"created"}} | []',
		'presence-input-changed/same': 'opening/instant | {} | []',
		'presence-input-changed/other': 'opening/instant | {} | []',
		'presence-detached': 'opening/instant | {"presence":{"kind":"none"}} | []',
		'presence-detached/other': 'opening/instant | {} | []',
		'mount-due': 'opening/instant | {} | []',
		'mount-due/other': 'opening/instant | {} | []',
		'unmount-due': 'opening/instant | {} | []',
		'unmount-due/other': 'opening/instant | {} | []',
		'panel-measured':
			'settling | {"natural":{"kind":"measured","size":{"width":100,"height":40}},"kind":"settling","extent":{"kind":"measured","size":{"width":100,"height":40}},"held":[]} | [{"type":"await-animations","wait":{"kind":"entered","change":3}}]',
		'panel-measured/animation':
			'settling | {"natural":{"kind":"measured","size":{"width":100,"height":40}},"kind":"settling","extent":{"kind":"measured","size":{"width":100,"height":40}},"held":[]} | [{"type":"await-animations","wait":{"kind":"entered","change":3}}]',
		'panel-measured/none':
			'settling | {"natural":{"kind":"measured","size":{"width":100,"height":40}},"kind":"settling","extent":{"kind":"measured","size":{"width":100,"height":40}},"held":[]} | [{"type":"await-animations","wait":{"kind":"entered","change":3}}]',
		'panel-measured/empty':
			'settling | {"natural":{"kind":"measured","size":{"width":0,"height":0}},"kind":"settling","extent":{"kind":"measured","size":{"width":0,"height":0}},"held":[]} | [{"type":"await-animations","wait":{"kind":"entered","change":3}}]',
		'panel-measured/held':
			'settling | {"natural":{"kind":"measured","size":{"width":100,"height":40}},"kind":"settling","extent":{"kind":"measured","size":{"width":100,"height":40}},"held":[{"property":"transition-duration","value":"123ms","priority":""}]} | [{"type":"restore-styles","panel":"p","styles":[{"property":"justify-content","value":"center","priority":""}]},{"type":"await-animations","wait":{"kind":"entered","change":3}}]',
		'panel-measured/stale': 'opening/instant | {} | []',
		'panel-missing':
			'settling | {"kind":"settling","extent":{"kind":"auto"},"held":[]} | [{"type":"await-animations","wait":{"kind":"entered","change":3}}]',
		'panel-missing/stale': 'opening/instant | {} | []',
		'wait-ended/opening-frame': 'opening/instant | {} | []',
		'wait-ended/entered': 'opening/instant | {} | []',
		'wait-ended/closing-frame': 'opening/instant | {} | []',
		'wait-ended/ending-frame': 'opening/instant | {} | []',
		'wait-ended/exited': 'opening/instant | {} | []',
		'wait-ended/reveal-decision': 'opening/instant | {} | []',
		'wait-ended/reveal-revert': 'opening/instant | {} | []',
		'wait-ended/stale': 'opening/instant | {} | []',
		'content-changed': 'opening/instant | {} | []',
		'content-changed/other': 'opening/instant | {} | []',
		'match-found/other': 'opening/instant | {} | []',
		'wait-interrupted': 'opening/instant | {} | []',
		'wait-interrupted/entered': 'opening/instant | {} | []',
		'wait-interrupted/stale': 'opening/instant | {} | []',
		'natural-measured': 'opening/instant | {} | []',
		'natural-measured/other': 'opening/instant | {} | []',
		'natural-unavailable': 'opening/instant | {} | []',
		destroyed: 'destroyed | {"kind":"destroyed"} | []',
	},
	entering: {
		initialized: 'entering | {} | []',
		'initialized/collapsed': 'entering | {} | []',
		'expanded-input-changed': 'entering | {} | []',
		'expanded-input-changed/collapsed':
			'closing | {"change":4,"kind":"closing","starting":true} | [{"type":"restore-styles","panel":"p","styles":[{"property":"justify-content","value":"center","priority":""}]},{"type":"measure-panel","change":4,"purpose":"closing"}]',
		'expanded-input-changed/unbound': 'entering | {} | []',
		'trigger-pressed':
			'entering+proposal | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":false,"reason":"trigger-press","origin":"press","source":"click"}} | [{"type":"announce-change","proposal":5,"expanded":false,"reason":"trigger-press","source":"click"}]',
		'trigger-pressed/disabled': 'entering | {} | []',
		'trigger-pressed/trigger-disabled': 'entering | {} | []',
		'program-toggle':
			'entering+proposal | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":false,"reason":"none","origin":"press","source":"code"}} | [{"type":"announce-change","proposal":5,"expanded":false,"reason":"none","source":"code"}]',
		'program-toggle/disabled': 'entering | {} | []',
		'trigger-toggle':
			'entering+proposal | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":false,"reason":"none","origin":"press","source":"code"}} | [{"type":"announce-change","proposal":5,"expanded":false,"reason":"none","source":"code"}]',
		'trigger-toggle/disabled': 'entering | {} | []',
		'trigger-toggle/trigger-disabled': 'entering | {} | []',
		'match-found': 'entering | {} | []',
		'match-found/disabled': 'entering | {} | []',
		'change-cancelled': 'entering | {} | []',
		'change-cancelled/stale': 'entering | {} | []',
		'change-announced': 'entering | {} | []',
		'change-announced/controlled': 'entering | {} | []',
		'change-announced/stale': 'entering | {} | []',
		'panel-attached':
			'entering | {"panel":{"kind":"attached","panel":"q","id":"custom","hiddenUntilFound":false,"others":[]},"held":[]} | []',
		'panel-attached/hidden-until-found':
			'entering~found | {"panel":{"kind":"attached","panel":"q","id":null,"hiddenUntilFound":true,"others":[]},"held":[]} | [{"type":"warn-kept-mounted"}]',
		'panel-attached/second':
			'entering | {"panel":{"kind":"attached","panel":"p","id":null,"hiddenUntilFound":false,"others":[{"panel":"q","id":"custom","hiddenUntilFound":false}]}} | [{"type":"report-second-panel","attached":"p","rejected":"q"}]',
		'panel-attached/again':
			'entering | {"panel":{"kind":"attached","panel":"p","id":"custom","hiddenUntilFound":false,"others":[]}} | []',
		'panel-input-changed':
			'entering | {"panel":{"kind":"attached","panel":"p","id":"renamed","hiddenUntilFound":false,"others":[]}} | []',
		'panel-input-changed/hidden-until-found':
			'entering~found | {"panel":{"kind":"attached","panel":"p","id":null,"hiddenUntilFound":true,"others":[]}} | [{"type":"warn-kept-mounted"}]',
		'panel-input-changed/other': 'entering | {} | []',
		'panel-detached': 'entering | {"panel":{"kind":"detached"},"held":[]} | []',
		'panel-detached/other': 'entering | {} | []',
		'animation-suppressed': 'entering | {} | []',
		'animation-suppressed/other': 'entering | {} | []',
		'presence-attached':
			'entering+queued | {"presence":{"kind":"attached","presence":"s","keepMounted":false,"view":"queued"}} | [{"type":"queue-mount","presence":"s"}]',
		'presence-attached/keep-mounted':
			'entering+queued | {"presence":{"kind":"attached","presence":"s","keepMounted":true,"view":"queued"}} | [{"type":"queue-mount","presence":"s"}]',
		'presence-input-changed':
			'entering | {"presence":{"kind":"attached","presence":"r","keepMounted":true,"view":"created"}} | []',
		'presence-input-changed/same': 'entering | {} | []',
		'presence-input-changed/other': 'entering | {} | []',
		'presence-detached': 'entering | {"presence":{"kind":"none"}} | []',
		'presence-detached/other': 'entering | {} | []',
		'mount-due': 'entering | {} | []',
		'mount-due/other': 'entering | {} | []',
		'unmount-due': 'entering | {} | []',
		'unmount-due/other': 'entering | {} | []',
		'panel-measured': 'entering | {} | []',
		'panel-measured/animation': 'entering | {} | []',
		'panel-measured/none': 'entering | {} | []',
		'panel-measured/empty': 'entering | {} | []',
		'panel-measured/held':
			'entering | {} | [{"type":"restore-styles","panel":"p","styles":[{"property":"justify-content","value":"center","priority":""},{"property":"transition-duration","value":"123ms","priority":""}]}]',
		'panel-measured/stale': 'entering | {} | []',
		'panel-missing': 'entering | {} | []',
		'panel-missing/stale': 'entering | {} | []',
		'wait-ended/opening-frame':
			'settling | {"kind":"settling","held":[]} | [{"type":"restore-styles","panel":"p","styles":[{"property":"justify-content","value":"center","priority":""}]},{"type":"await-animations","wait":{"kind":"entered","change":3}}]',
		'wait-ended/entered': 'entering | {} | []',
		'wait-ended/closing-frame': 'entering | {} | []',
		'wait-ended/ending-frame': 'entering | {} | []',
		'wait-ended/exited': 'entering | {} | []',
		'wait-ended/reveal-decision': 'entering | {} | []',
		'wait-ended/reveal-revert': 'entering | {} | []',
		'wait-ended/stale': 'entering | {} | []',
		'content-changed': 'entering | {} | []',
		'content-changed/other': 'entering | {} | []',
		'match-found/other': 'entering | {} | []',
		'wait-interrupted': 'entering | {} | []',
		'wait-interrupted/entered': 'entering | {} | []',
		'wait-interrupted/stale': 'entering | {} | []',
		'natural-measured': 'entering | {} | []',
		'natural-measured/other': 'entering | {} | []',
		'natural-unavailable': 'entering | {} | []',
		destroyed: 'destroyed | {"kind":"destroyed"} | []',
	},
	settling: {
		initialized: 'settling | {} | []',
		'initialized/collapsed': 'settling | {} | []',
		'expanded-input-changed': 'settling | {} | []',
		'expanded-input-changed/collapsed':
			'closing | {"change":4,"kind":"closing","starting":false} | [{"type":"restore-styles","panel":"p","styles":[{"property":"transition-duration","value":"123ms","priority":""}]},{"type":"measure-panel","change":4,"purpose":"closing"}]',
		'expanded-input-changed/unbound': 'settling | {} | []',
		'trigger-pressed':
			'settling+proposal | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":false,"reason":"trigger-press","origin":"press","source":"click"}} | [{"type":"announce-change","proposal":5,"expanded":false,"reason":"trigger-press","source":"click"}]',
		'trigger-pressed/disabled': 'settling | {} | []',
		'trigger-pressed/trigger-disabled': 'settling | {} | []',
		'program-toggle':
			'settling+proposal | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":false,"reason":"none","origin":"press","source":"code"}} | [{"type":"announce-change","proposal":5,"expanded":false,"reason":"none","source":"code"}]',
		'program-toggle/disabled': 'settling | {} | []',
		'trigger-toggle':
			'settling+proposal | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":false,"reason":"none","origin":"press","source":"code"}} | [{"type":"announce-change","proposal":5,"expanded":false,"reason":"none","source":"code"}]',
		'trigger-toggle/disabled': 'settling | {} | []',
		'trigger-toggle/trigger-disabled': 'settling | {} | []',
		'match-found': 'settling | {} | []',
		'match-found/disabled': 'settling | {} | []',
		'change-cancelled': 'settling | {} | []',
		'change-cancelled/stale': 'settling | {} | []',
		'change-announced': 'settling | {} | []',
		'change-announced/controlled': 'settling | {} | []',
		'change-announced/stale': 'settling | {} | []',
		'panel-attached':
			'settling | {"panel":{"kind":"attached","panel":"q","id":"custom","hiddenUntilFound":false,"others":[]},"held":[]} | []',
		'panel-attached/hidden-until-found':
			'settling~found | {"panel":{"kind":"attached","panel":"q","id":null,"hiddenUntilFound":true,"others":[]},"held":[]} | [{"type":"warn-kept-mounted"}]',
		'panel-attached/second':
			'settling | {"panel":{"kind":"attached","panel":"p","id":null,"hiddenUntilFound":false,"others":[{"panel":"q","id":"custom","hiddenUntilFound":false}]}} | [{"type":"report-second-panel","attached":"p","rejected":"q"}]',
		'panel-attached/again':
			'settling | {"panel":{"kind":"attached","panel":"p","id":"custom","hiddenUntilFound":false,"others":[]}} | []',
		'panel-input-changed':
			'settling | {"panel":{"kind":"attached","panel":"p","id":"renamed","hiddenUntilFound":false,"others":[]}} | []',
		'panel-input-changed/hidden-until-found':
			'settling~found | {"panel":{"kind":"attached","panel":"p","id":null,"hiddenUntilFound":true,"others":[]}} | [{"type":"warn-kept-mounted"}]',
		'panel-input-changed/other': 'settling | {} | []',
		'panel-detached': 'settling | {"panel":{"kind":"detached"},"held":[]} | []',
		'panel-detached/other': 'settling | {} | []',
		'animation-suppressed': 'settling | {} | []',
		'animation-suppressed/other': 'settling | {} | []',
		'presence-attached':
			'settling+queued | {"presence":{"kind":"attached","presence":"s","keepMounted":false,"view":"queued"}} | [{"type":"queue-mount","presence":"s"}]',
		'presence-attached/keep-mounted':
			'settling+queued | {"presence":{"kind":"attached","presence":"s","keepMounted":true,"view":"queued"}} | [{"type":"queue-mount","presence":"s"}]',
		'presence-input-changed':
			'settling | {"presence":{"kind":"attached","presence":"r","keepMounted":true,"view":"created"}} | []',
		'presence-input-changed/same': 'settling | {} | []',
		'presence-input-changed/other': 'settling | {} | []',
		'presence-detached': 'settling | {"presence":{"kind":"none"}} | []',
		'presence-detached/other': 'settling | {} | []',
		'mount-due': 'settling | {} | []',
		'mount-due/other': 'settling | {} | []',
		'unmount-due': 'settling | {} | []',
		'unmount-due/other': 'settling | {} | []',
		'panel-measured': 'settling | {} | []',
		'panel-measured/animation': 'settling | {} | []',
		'panel-measured/none': 'settling | {} | []',
		'panel-measured/empty': 'settling | {} | []',
		'panel-measured/held':
			'settling | {} | [{"type":"restore-styles","panel":"p","styles":[{"property":"justify-content","value":"center","priority":""},{"property":"transition-duration","value":"123ms","priority":""}]}]',
		'panel-measured/stale': 'settling | {} | []',
		'panel-missing': 'settling | {} | []',
		'panel-missing/stale': 'settling | {} | []',
		'wait-ended/opening-frame': 'settling | {} | []',
		'wait-ended/entered':
			'open | {"kind":"open","mountAnimation":"allowed"} | [{"type":"measure-natural","panel":"p"}]',
		'wait-ended/closing-frame': 'settling | {} | []',
		'wait-ended/ending-frame': 'settling | {} | []',
		'wait-ended/exited': 'settling | {} | []',
		'wait-ended/reveal-decision': 'settling | {} | []',
		'wait-ended/reveal-revert': 'settling | {} | []',
		'wait-ended/stale': 'settling | {} | []',
		'content-changed': 'settling | {} | []',
		'content-changed/other': 'settling | {} | []',
		'match-found/other': 'settling | {} | []',
		'wait-interrupted': 'settling | {} | []',
		'wait-interrupted/entered': 'settling | {} | [{"type":"await-animations","wait":{"kind":"entered","change":3}}]',
		'wait-interrupted/stale': 'settling | {} | []',
		'natural-measured': 'settling | {} | []',
		'natural-measured/other': 'settling | {} | []',
		'natural-unavailable': 'settling | {} | []',
		destroyed: 'destroyed | {"kind":"destroyed"} | []',
	},
	open: {
		initialized: 'open | {} | []',
		'initialized/collapsed': 'open | {} | []',
		'expanded-input-changed': 'open | {} | []',
		'expanded-input-changed/collapsed':
			'closing | {"change":4,"kind":"closing","extent":{"kind":"auto"},"starting":false} | [{"type":"measure-panel","change":4,"purpose":"closing"}]',
		'expanded-input-changed/unbound': 'open | {} | []',
		'trigger-pressed':
			'open+proposal | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":false,"reason":"trigger-press","origin":"press","source":"click"}} | [{"type":"announce-change","proposal":5,"expanded":false,"reason":"trigger-press","source":"click"}]',
		'trigger-pressed/disabled': 'open | {} | []',
		'trigger-pressed/trigger-disabled': 'open | {} | []',
		'program-toggle':
			'open+proposal | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":false,"reason":"none","origin":"press","source":"code"}} | [{"type":"announce-change","proposal":5,"expanded":false,"reason":"none","source":"code"}]',
		'program-toggle/disabled': 'open | {} | []',
		'trigger-toggle':
			'open+proposal | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":false,"reason":"none","origin":"press","source":"code"}} | [{"type":"announce-change","proposal":5,"expanded":false,"reason":"none","source":"code"}]',
		'trigger-toggle/disabled': 'open | {} | []',
		'trigger-toggle/trigger-disabled': 'open | {} | []',
		'match-found': 'open | {} | []',
		'match-found/disabled': 'open | {} | []',
		'change-cancelled': 'open | {} | []',
		'change-cancelled/stale': 'open | {} | []',
		'change-announced': 'open | {} | []',
		'change-announced/controlled': 'open | {} | []',
		'change-announced/stale': 'open | {} | []',
		'panel-attached':
			'open | {"panel":{"kind":"attached","panel":"q","id":"custom","hiddenUntilFound":false,"others":[]}} | []',
		'panel-attached/hidden-until-found':
			'open~found | {"panel":{"kind":"attached","panel":"q","id":null,"hiddenUntilFound":true,"others":[]}} | [{"type":"warn-kept-mounted"}]',
		'panel-attached/second':
			'open | {"panel":{"kind":"attached","panel":"p","id":null,"hiddenUntilFound":false,"others":[{"panel":"q","id":"custom","hiddenUntilFound":false}]}} | [{"type":"report-second-panel","attached":"p","rejected":"q"}]',
		'panel-attached/again':
			'open | {"panel":{"kind":"attached","panel":"p","id":"custom","hiddenUntilFound":false,"others":[]}} | []',
		'panel-input-changed':
			'open | {"panel":{"kind":"attached","panel":"p","id":"renamed","hiddenUntilFound":false,"others":[]}} | []',
		'panel-input-changed/hidden-until-found':
			'open~found | {"panel":{"kind":"attached","panel":"p","id":null,"hiddenUntilFound":true,"others":[]}} | [{"type":"warn-kept-mounted"}]',
		'panel-input-changed/other': 'open | {} | []',
		'panel-detached': 'open | {"panel":{"kind":"detached"}} | []',
		'panel-detached/other': 'open | {} | []',
		'animation-suppressed': 'open | {"held":[{"property":"animation-name","value":"","priority":""}]} | []',
		'animation-suppressed/other': 'open | {} | []',
		'presence-attached':
			'open+queued | {"presence":{"kind":"attached","presence":"s","keepMounted":false,"view":"queued"}} | [{"type":"queue-mount","presence":"s"}]',
		'presence-attached/keep-mounted':
			'open+queued | {"presence":{"kind":"attached","presence":"s","keepMounted":true,"view":"queued"}} | [{"type":"queue-mount","presence":"s"}]',
		'presence-input-changed':
			'open | {"presence":{"kind":"attached","presence":"r","keepMounted":true,"view":"created"}} | []',
		'presence-input-changed/same': 'open | {} | []',
		'presence-input-changed/other': 'open | {} | []',
		'presence-detached': 'open | {"presence":{"kind":"none"}} | []',
		'presence-detached/other': 'open | {} | []',
		'mount-due': 'open | {} | []',
		'mount-due/other': 'open | {} | []',
		'unmount-due': 'open | {} | []',
		'unmount-due/other': 'open | {} | []',
		'panel-measured': 'open | {} | []',
		'panel-measured/animation': 'open | {} | []',
		'panel-measured/none': 'open | {} | []',
		'panel-measured/empty': 'open | {} | []',
		'panel-measured/held':
			'open | {} | [{"type":"restore-styles","panel":"p","styles":[{"property":"justify-content","value":"center","priority":""},{"property":"transition-duration","value":"123ms","priority":""}]}]',
		'panel-measured/stale': 'open | {} | []',
		'panel-missing': 'open | {} | []',
		'panel-missing/stale': 'open | {} | []',
		'wait-ended/opening-frame': 'open | {} | []',
		'wait-ended/entered': 'open | {} | []',
		'wait-ended/closing-frame': 'open | {} | []',
		'wait-ended/ending-frame': 'open | {} | []',
		'wait-ended/exited': 'open | {} | []',
		'wait-ended/reveal-decision': 'open | {} | []',
		'wait-ended/reveal-revert': 'open | {} | []',
		'wait-ended/stale': 'open | {} | []',
		'content-changed': 'open | {} | [{"type":"measure-natural","panel":"p"}]',
		'content-changed/other': 'open | {} | []',
		'match-found/other': 'open | {} | []',
		'wait-interrupted': 'open | {} | []',
		'wait-interrupted/entered': 'open | {} | []',
		'wait-interrupted/stale': 'open | {} | []',
		'natural-measured': 'open | {"natural":{"kind":"measured","size":{"width":100,"height":40}}} | []',
		'natural-measured/other': 'open | {} | []',
		'natural-unavailable': 'open | {} | []',
		destroyed: 'destroyed | {"kind":"destroyed"} | []',
	},
	'open/suppressed': {
		initialized: 'open/suppressed | {} | []',
		'initialized/collapsed': 'open/suppressed | {} | []',
		'expanded-input-changed': 'open/suppressed | {} | []',
		'expanded-input-changed/collapsed':
			'closing | {"change":4,"kind":"closing","extent":{"kind":"auto"},"starting":false} | [{"type":"measure-panel","change":4,"purpose":"closing"}]',
		'expanded-input-changed/unbound': 'open/suppressed | {} | []',
		'trigger-pressed':
			'open/suppressed+proposal | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":false,"reason":"trigger-press","origin":"press","source":"click"}} | [{"type":"announce-change","proposal":5,"expanded":false,"reason":"trigger-press","source":"click"}]',
		'trigger-pressed/disabled': 'open/suppressed | {} | []',
		'trigger-pressed/trigger-disabled': 'open/suppressed | {} | []',
		'program-toggle':
			'open/suppressed+proposal | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":false,"reason":"none","origin":"press","source":"code"}} | [{"type":"announce-change","proposal":5,"expanded":false,"reason":"none","source":"code"}]',
		'program-toggle/disabled': 'open/suppressed | {} | []',
		'trigger-toggle':
			'open/suppressed+proposal | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":false,"reason":"none","origin":"press","source":"code"}} | [{"type":"announce-change","proposal":5,"expanded":false,"reason":"none","source":"code"}]',
		'trigger-toggle/disabled': 'open/suppressed | {} | []',
		'trigger-toggle/trigger-disabled': 'open/suppressed | {} | []',
		'match-found': 'open/suppressed | {} | []',
		'match-found/disabled': 'open/suppressed | {} | []',
		'change-cancelled': 'open/suppressed | {} | []',
		'change-cancelled/stale': 'open/suppressed | {} | []',
		'change-announced': 'open/suppressed | {} | []',
		'change-announced/controlled': 'open/suppressed | {} | []',
		'change-announced/stale': 'open/suppressed | {} | []',
		'panel-attached':
			'open/suppressed | {"panel":{"kind":"attached","panel":"q","id":"custom","hiddenUntilFound":false,"others":[]}} | [{"type":"suppress-animation","panel":"q"}]',
		'panel-attached/hidden-until-found':
			'open/suppressed~found | {"panel":{"kind":"attached","panel":"q","id":null,"hiddenUntilFound":true,"others":[]}} | [{"type":"warn-kept-mounted"},{"type":"suppress-animation","panel":"q"}]',
		'panel-attached/second':
			'open/suppressed | {"panel":{"kind":"attached","panel":"p","id":null,"hiddenUntilFound":false,"others":[{"panel":"q","id":"custom","hiddenUntilFound":false}]}} | [{"type":"report-second-panel","attached":"p","rejected":"q"}]',
		'panel-attached/again':
			'open/suppressed | {"panel":{"kind":"attached","panel":"p","id":"custom","hiddenUntilFound":false,"others":[]}} | []',
		'panel-input-changed':
			'open/suppressed | {"panel":{"kind":"attached","panel":"p","id":"renamed","hiddenUntilFound":false,"others":[]}} | []',
		'panel-input-changed/hidden-until-found':
			'open/suppressed~found | {"panel":{"kind":"attached","panel":"p","id":null,"hiddenUntilFound":true,"others":[]}} | [{"type":"warn-kept-mounted"}]',
		'panel-input-changed/other': 'open/suppressed | {} | []',
		'panel-detached': 'open/suppressed | {"panel":{"kind":"detached"}} | []',
		'panel-detached/other': 'open/suppressed | {} | []',
		'animation-suppressed': 'open/suppressed | {"held":[{"property":"animation-name","value":"","priority":""}]} | []',
		'animation-suppressed/other': 'open/suppressed | {} | []',
		'presence-attached':
			'open/suppressed+queued | {"presence":{"kind":"attached","presence":"s","keepMounted":false,"view":"queued"}} | [{"type":"queue-mount","presence":"s"}]',
		'presence-attached/keep-mounted':
			'open/suppressed+queued | {"presence":{"kind":"attached","presence":"s","keepMounted":true,"view":"queued"}} | [{"type":"queue-mount","presence":"s"}]',
		'presence-input-changed':
			'open/suppressed | {"presence":{"kind":"attached","presence":"r","keepMounted":true,"view":"created"}} | []',
		'presence-input-changed/same': 'open/suppressed | {} | []',
		'presence-input-changed/other': 'open/suppressed | {} | []',
		'presence-detached': 'open/suppressed | {"presence":{"kind":"none"}} | []',
		'presence-detached/other': 'open/suppressed | {} | []',
		'mount-due': 'open/suppressed | {} | []',
		'mount-due/other': 'open/suppressed | {} | []',
		'unmount-due': 'open/suppressed | {} | []',
		'unmount-due/other': 'open/suppressed | {} | []',
		'panel-measured': 'open/suppressed | {} | []',
		'panel-measured/animation': 'open/suppressed | {} | []',
		'panel-measured/none': 'open/suppressed | {} | []',
		'panel-measured/empty': 'open/suppressed | {} | []',
		'panel-measured/held':
			'open/suppressed | {} | [{"type":"restore-styles","panel":"p","styles":[{"property":"justify-content","value":"center","priority":""},{"property":"transition-duration","value":"123ms","priority":""}]}]',
		'panel-measured/stale': 'open/suppressed | {} | []',
		'panel-missing': 'open/suppressed | {} | []',
		'panel-missing/stale': 'open/suppressed | {} | []',
		'wait-ended/opening-frame': 'open/suppressed | {} | []',
		'wait-ended/entered': 'open/suppressed | {} | []',
		'wait-ended/closing-frame': 'open/suppressed | {} | []',
		'wait-ended/ending-frame': 'open/suppressed | {} | []',
		'wait-ended/exited': 'open/suppressed | {} | []',
		'wait-ended/reveal-decision': 'open/suppressed | {} | []',
		'wait-ended/reveal-revert': 'open/suppressed | {} | []',
		'wait-ended/stale': 'open/suppressed | {} | []',
		'content-changed': 'open/suppressed | {} | [{"type":"measure-natural","panel":"p"}]',
		'content-changed/other': 'open/suppressed | {} | []',
		'match-found/other': 'open/suppressed | {} | []',
		'wait-interrupted': 'open/suppressed | {} | []',
		'wait-interrupted/entered': 'open/suppressed | {} | []',
		'wait-interrupted/stale': 'open/suppressed | {} | []',
		'natural-measured': 'open/suppressed | {"natural":{"kind":"measured","size":{"width":100,"height":40}}} | []',
		'natural-measured/other': 'open/suppressed | {} | []',
		'natural-unavailable': 'open/suppressed | {} | []',
		destroyed: 'destroyed | {"kind":"destroyed"} | []',
	},
	'open+queued': {
		initialized: 'open+queued | {} | []',
		'initialized/collapsed': 'open+queued | {} | []',
		'expanded-input-changed': 'open+queued | {} | []',
		'expanded-input-changed/collapsed':
			'closing+queued | {"change":4,"kind":"closing","extent":{"kind":"auto"},"starting":false} | [{"type":"measure-panel","change":4,"purpose":"closing"}]',
		'expanded-input-changed/unbound': 'open+queued | {} | []',
		'trigger-pressed':
			'open+proposal+queued | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":false,"reason":"trigger-press","origin":"press","source":"click"}} | [{"type":"announce-change","proposal":5,"expanded":false,"reason":"trigger-press","source":"click"}]',
		'trigger-pressed/disabled': 'open+queued | {} | []',
		'trigger-pressed/trigger-disabled': 'open+queued | {} | []',
		'program-toggle':
			'open+proposal+queued | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":false,"reason":"none","origin":"press","source":"code"}} | [{"type":"announce-change","proposal":5,"expanded":false,"reason":"none","source":"code"}]',
		'program-toggle/disabled': 'open+queued | {} | []',
		'trigger-toggle':
			'open+proposal+queued | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":false,"reason":"none","origin":"press","source":"code"}} | [{"type":"announce-change","proposal":5,"expanded":false,"reason":"none","source":"code"}]',
		'trigger-toggle/disabled': 'open+queued | {} | []',
		'trigger-toggle/trigger-disabled': 'open+queued | {} | []',
		'match-found': 'open+queued | {} | []',
		'match-found/disabled': 'open+queued | {} | []',
		'change-cancelled': 'open+queued | {} | []',
		'change-cancelled/stale': 'open+queued | {} | []',
		'change-announced': 'open+queued | {} | []',
		'change-announced/controlled': 'open+queued | {} | []',
		'change-announced/stale': 'open+queued | {} | []',
		'panel-attached':
			'open+queued | {"panel":{"kind":"attached","panel":"q","id":"custom","hiddenUntilFound":false,"others":[]}} | []',
		'panel-attached/hidden-until-found':
			'open~found+queued | {"panel":{"kind":"attached","panel":"q","id":null,"hiddenUntilFound":true,"others":[]}} | [{"type":"warn-kept-mounted"}]',
		'panel-attached/second':
			'open+queued | {"panel":{"kind":"attached","panel":"p","id":null,"hiddenUntilFound":false,"others":[{"panel":"q","id":"custom","hiddenUntilFound":false}]}} | [{"type":"report-second-panel","attached":"p","rejected":"q"}]',
		'panel-attached/again':
			'open+queued | {"panel":{"kind":"attached","panel":"p","id":"custom","hiddenUntilFound":false,"others":[]}} | []',
		'panel-input-changed':
			'open+queued | {"panel":{"kind":"attached","panel":"p","id":"renamed","hiddenUntilFound":false,"others":[]}} | []',
		'panel-input-changed/hidden-until-found':
			'open~found+queued | {"panel":{"kind":"attached","panel":"p","id":null,"hiddenUntilFound":true,"others":[]}} | [{"type":"warn-kept-mounted"}]',
		'panel-input-changed/other': 'open+queued | {} | []',
		'panel-detached': 'open+queued | {"panel":{"kind":"detached"}} | []',
		'panel-detached/other': 'open+queued | {} | []',
		'animation-suppressed': 'open+queued | {"held":[{"property":"animation-name","value":"","priority":""}]} | []',
		'animation-suppressed/other': 'open+queued | {} | []',
		'presence-attached':
			'open+queued | {"presence":{"kind":"attached","presence":"s","keepMounted":false,"view":"queued"}} | [{"type":"queue-mount","presence":"s"}]',
		'presence-attached/keep-mounted':
			'open+queued | {"presence":{"kind":"attached","presence":"s","keepMounted":true,"view":"queued"}} | [{"type":"queue-mount","presence":"s"}]',
		'presence-input-changed':
			'open+queued | {"presence":{"kind":"attached","presence":"r","keepMounted":true,"view":"queued"}} | []',
		'presence-input-changed/same': 'open+queued | {} | []',
		'presence-input-changed/other': 'open+queued | {} | []',
		'presence-detached': 'open | {"presence":{"kind":"none"}} | []',
		'presence-detached/other': 'open+queued | {} | []',
		'mount-due':
			'open | {"presence":{"kind":"attached","presence":"r","keepMounted":false,"view":"created"}} | [{"type":"mount-panel","presence":"r"}]',
		'mount-due/other': 'open+queued | {} | []',
		'unmount-due': 'open+queued | {} | []',
		'unmount-due/other': 'open+queued | {} | []',
		'panel-measured': 'open+queued | {} | []',
		'panel-measured/animation': 'open+queued | {} | []',
		'panel-measured/none': 'open+queued | {} | []',
		'panel-measured/empty': 'open+queued | {} | []',
		'panel-measured/held':
			'open+queued | {} | [{"type":"restore-styles","panel":"p","styles":[{"property":"justify-content","value":"center","priority":""},{"property":"transition-duration","value":"123ms","priority":""}]}]',
		'panel-measured/stale': 'open+queued | {} | []',
		'panel-missing': 'open+queued | {} | []',
		'panel-missing/stale': 'open+queued | {} | []',
		'wait-ended/opening-frame': 'open+queued | {} | []',
		'wait-ended/entered': 'open+queued | {} | []',
		'wait-ended/closing-frame': 'open+queued | {} | []',
		'wait-ended/ending-frame': 'open+queued | {} | []',
		'wait-ended/exited': 'open+queued | {} | []',
		'wait-ended/reveal-decision': 'open+queued | {} | []',
		'wait-ended/reveal-revert': 'open+queued | {} | []',
		'wait-ended/stale': 'open+queued | {} | []',
		'content-changed': 'open+queued | {} | [{"type":"measure-natural","panel":"p"}]',
		'content-changed/other': 'open+queued | {} | []',
		'match-found/other': 'open+queued | {} | []',
		'wait-interrupted': 'open+queued | {} | []',
		'wait-interrupted/entered': 'open+queued | {} | []',
		'wait-interrupted/stale': 'open+queued | {} | []',
		'natural-measured': 'open+queued | {"natural":{"kind":"measured","size":{"width":100,"height":40}}} | []',
		'natural-measured/other': 'open+queued | {} | []',
		'natural-unavailable': 'open+queued | {} | []',
		destroyed: 'destroyed | {"kind":"destroyed"} | []',
	},
	'open+proposal': {
		initialized: 'open+proposal | {} | []',
		'initialized/collapsed': 'open+proposal | {} | []',
		'expanded-input-changed': 'open+proposal | {} | []',
		'expanded-input-changed/collapsed':
			'closing+proposal | {"change":4,"kind":"closing","extent":{"kind":"auto"},"starting":false} | [{"type":"restore-styles","panel":"p","styles":[{"property":"transition-duration","value":"123ms","priority":""}]},{"type":"measure-panel","change":4,"purpose":"closing"}]',
		'expanded-input-changed/unbound': 'open+proposal | {} | []',
		'trigger-pressed': 'open+proposal | {} | []',
		'trigger-pressed/disabled': 'open+proposal | {} | []',
		'trigger-pressed/trigger-disabled': 'open+proposal | {} | []',
		'program-toggle': 'open+proposal | {} | []',
		'program-toggle/disabled': 'open+proposal | {} | []',
		'trigger-toggle': 'open+proposal | {} | []',
		'trigger-toggle/disabled': 'open+proposal | {} | []',
		'trigger-toggle/trigger-disabled': 'open+proposal | {} | []',
		'match-found': 'open+proposal | {} | []',
		'match-found/disabled': 'open+proposal | {} | []',
		'change-cancelled': 'open | {"proposal":{"kind":"none"}} | []',
		'change-cancelled/stale': 'open+proposal | {} | []',
		'change-announced':
			'closing | {"change":4,"proposal":{"kind":"none"},"kind":"closing","extent":{"kind":"auto"},"starting":false} | [{"type":"emit-change","expanded":false,"reason":"trigger-press","source":"click"},{"type":"restore-styles","panel":"p","styles":[{"property":"transition-duration","value":"123ms","priority":""}]},{"type":"measure-panel","change":4,"purpose":"closing"}]',
		'change-announced/controlled':
			'open | {"proposal":{"kind":"none"}} | [{"type":"emit-change","expanded":false,"reason":"trigger-press","source":"click"}]',
		'change-announced/stale': 'open+proposal | {} | []',
		'panel-attached':
			'open+proposal | {"panel":{"kind":"attached","panel":"q","id":"custom","hiddenUntilFound":false,"others":[]},"held":[]} | []',
		'panel-attached/hidden-until-found':
			'open~found+proposal | {"panel":{"kind":"attached","panel":"q","id":null,"hiddenUntilFound":true,"others":[]},"held":[]} | [{"type":"warn-kept-mounted"}]',
		'panel-attached/second':
			'open+proposal | {"panel":{"kind":"attached","panel":"p","id":null,"hiddenUntilFound":false,"others":[{"panel":"q","id":"custom","hiddenUntilFound":false}]}} | [{"type":"report-second-panel","attached":"p","rejected":"q"}]',
		'panel-attached/again':
			'open+proposal | {"panel":{"kind":"attached","panel":"p","id":"custom","hiddenUntilFound":false,"others":[]}} | []',
		'panel-input-changed':
			'open+proposal | {"panel":{"kind":"attached","panel":"p","id":"renamed","hiddenUntilFound":false,"others":[]}} | []',
		'panel-input-changed/hidden-until-found':
			'open~found+proposal | {"panel":{"kind":"attached","panel":"p","id":null,"hiddenUntilFound":true,"others":[]}} | [{"type":"warn-kept-mounted"}]',
		'panel-input-changed/other': 'open+proposal | {} | []',
		'panel-detached': 'open+proposal | {"panel":{"kind":"detached"},"held":[]} | []',
		'panel-detached/other': 'open+proposal | {} | []',
		'animation-suppressed':
			'open+proposal | {"held":[{"property":"transition-duration","value":"123ms","priority":""},{"property":"animation-name","value":"","priority":""}]} | []',
		'animation-suppressed/other': 'open+proposal | {} | []',
		'presence-attached':
			'open+proposal+queued | {"presence":{"kind":"attached","presence":"s","keepMounted":false,"view":"queued"}} | [{"type":"queue-mount","presence":"s"}]',
		'presence-attached/keep-mounted':
			'open+proposal+queued | {"presence":{"kind":"attached","presence":"s","keepMounted":true,"view":"queued"}} | [{"type":"queue-mount","presence":"s"}]',
		'presence-input-changed':
			'open+proposal | {"presence":{"kind":"attached","presence":"r","keepMounted":true,"view":"created"}} | []',
		'presence-input-changed/same': 'open+proposal | {} | []',
		'presence-input-changed/other': 'open+proposal | {} | []',
		'presence-detached': 'open+proposal | {"presence":{"kind":"none"}} | []',
		'presence-detached/other': 'open+proposal | {} | []',
		'mount-due': 'open+proposal | {} | []',
		'mount-due/other': 'open+proposal | {} | []',
		'unmount-due': 'open+proposal | {} | []',
		'unmount-due/other': 'open+proposal | {} | []',
		'panel-measured': 'open+proposal | {} | []',
		'panel-measured/animation': 'open+proposal | {} | []',
		'panel-measured/none': 'open+proposal | {} | []',
		'panel-measured/empty': 'open+proposal | {} | []',
		'panel-measured/held':
			'open+proposal | {} | [{"type":"restore-styles","panel":"p","styles":[{"property":"justify-content","value":"center","priority":""},{"property":"transition-duration","value":"123ms","priority":""}]}]',
		'panel-measured/stale': 'open+proposal | {} | []',
		'panel-missing': 'open+proposal | {} | []',
		'panel-missing/stale': 'open+proposal | {} | []',
		'wait-ended/opening-frame': 'open+proposal | {} | []',
		'wait-ended/entered': 'open+proposal | {} | []',
		'wait-ended/closing-frame': 'open+proposal | {} | []',
		'wait-ended/ending-frame': 'open+proposal | {} | []',
		'wait-ended/exited': 'open+proposal | {} | []',
		'wait-ended/reveal-decision': 'open+proposal | {} | []',
		'wait-ended/reveal-revert': 'open+proposal | {} | []',
		'wait-ended/stale': 'open+proposal | {} | []',
		'content-changed': 'open+proposal | {} | [{"type":"measure-natural","panel":"p"}]',
		'content-changed/other': 'open+proposal | {} | []',
		'match-found/other': 'open+proposal | {} | []',
		'wait-interrupted': 'open+proposal | {} | []',
		'wait-interrupted/entered': 'open+proposal | {} | []',
		'wait-interrupted/stale': 'open+proposal | {} | []',
		'natural-measured': 'open+proposal | {"natural":{"kind":"measured","size":{"width":100,"height":40}}} | []',
		'natural-measured/other': 'open+proposal | {} | []',
		'natural-unavailable': 'open+proposal | {} | []',
		destroyed: 'destroyed | {"kind":"destroyed"} | []',
	},
	closing: {
		initialized: 'closing | {} | []',
		'initialized/collapsed': 'closing | {} | []',
		'expanded-input-changed':
			'opening | {"change":4,"kind":"opening","instant":false} | [{"type":"measure-panel","change":4,"purpose":"opening"}]',
		'expanded-input-changed/collapsed': 'closing | {} | []',
		'expanded-input-changed/unbound': 'closing | {} | []',
		'trigger-pressed':
			'closing+proposal | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":true,"reason":"trigger-press","origin":"press","source":"click"}} | [{"type":"announce-change","proposal":5,"expanded":true,"reason":"trigger-press","source":"click"}]',
		'trigger-pressed/disabled': 'closing | {} | []',
		'trigger-pressed/trigger-disabled': 'closing | {} | []',
		'program-toggle':
			'closing+proposal | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":true,"reason":"none","origin":"press","source":"code"}} | [{"type":"announce-change","proposal":5,"expanded":true,"reason":"none","source":"code"}]',
		'program-toggle/disabled': 'closing | {} | []',
		'trigger-toggle':
			'closing+proposal | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":true,"reason":"none","origin":"press","source":"code"}} | [{"type":"announce-change","proposal":5,"expanded":true,"reason":"none","source":"code"}]',
		'trigger-toggle/disabled': 'closing | {} | []',
		'trigger-toggle/trigger-disabled': 'closing | {} | []',
		'match-found': 'closing | {} | []',
		'match-found/disabled': 'closing | {} | []',
		'change-cancelled': 'closing | {} | []',
		'change-cancelled/stale': 'closing | {} | []',
		'change-announced': 'closing | {} | []',
		'change-announced/controlled': 'closing | {} | []',
		'change-announced/stale': 'closing | {} | []',
		'panel-attached':
			'closing | {"panel":{"kind":"attached","panel":"q","id":"custom","hiddenUntilFound":false,"others":[]}} | []',
		'panel-attached/hidden-until-found':
			'closing~found | {"panel":{"kind":"attached","panel":"q","id":null,"hiddenUntilFound":true,"others":[]}} | [{"type":"warn-kept-mounted"}]',
		'panel-attached/second':
			'closing | {"panel":{"kind":"attached","panel":"p","id":null,"hiddenUntilFound":false,"others":[{"panel":"q","id":"custom","hiddenUntilFound":false}]}} | [{"type":"report-second-panel","attached":"p","rejected":"q"}]',
		'panel-attached/again':
			'closing | {"panel":{"kind":"attached","panel":"p","id":"custom","hiddenUntilFound":false,"others":[]}} | []',
		'panel-input-changed':
			'closing | {"panel":{"kind":"attached","panel":"p","id":"renamed","hiddenUntilFound":false,"others":[]}} | []',
		'panel-input-changed/hidden-until-found':
			'closing~found | {"panel":{"kind":"attached","panel":"p","id":null,"hiddenUntilFound":true,"others":[]}} | [{"type":"warn-kept-mounted"}]',
		'panel-input-changed/other': 'closing | {} | []',
		'panel-detached': 'closing | {"panel":{"kind":"detached"}} | []',
		'panel-detached/other': 'closing | {} | []',
		'animation-suppressed': 'closing | {} | []',
		'animation-suppressed/other': 'closing | {} | []',
		'presence-attached':
			'closing+queued | {"presence":{"kind":"attached","presence":"s","keepMounted":false,"view":"queued"}} | [{"type":"queue-mount","presence":"s"}]',
		'presence-attached/keep-mounted':
			'closing+queued | {"presence":{"kind":"attached","presence":"s","keepMounted":true,"view":"queued"}} | [{"type":"queue-mount","presence":"s"}]',
		'presence-input-changed':
			'closing | {"presence":{"kind":"attached","presence":"r","keepMounted":true,"view":"created"}} | []',
		'presence-input-changed/same': 'closing | {} | []',
		'presence-input-changed/other': 'closing | {} | []',
		'presence-detached': 'closing | {"presence":{"kind":"none"}} | []',
		'presence-detached/other': 'closing | {} | []',
		'mount-due': 'closing | {} | []',
		'mount-due/other': 'closing | {} | []',
		'unmount-due': 'closing | {} | []',
		'unmount-due/other': 'closing | {} | []',
		'panel-measured':
			'leaving | {"kind":"leaving","extent":{"kind":"measured","size":{"width":100,"height":40}},"motion":"transition"} | [{"type":"await-frame","wait":{"kind":"closing-frame","change":3}}]',
		'panel-measured/animation':
			'leaving | {"kind":"leaving","extent":{"kind":"measured","size":{"width":100,"height":40}},"motion":"animation"} | [{"type":"await-frame","wait":{"kind":"closing-frame","change":3}}]',
		'panel-measured/none':
			'closed+removing | {"presence":{"kind":"attached","presence":"r","keepMounted":false,"view":"removing"},"kind":"closed","motion":"none","reveal":{"kind":"none"}} | [{"type":"queue-unmount","presence":"r"}]',
		'panel-measured/empty':
			'closed+removing | {"presence":{"kind":"attached","presence":"r","keepMounted":false,"view":"removing"},"kind":"closed","motion":"transition","reveal":{"kind":"none"}} | [{"type":"queue-unmount","presence":"r"}]',
		'panel-measured/held':
			'leaving | {"kind":"leaving","extent":{"kind":"measured","size":{"width":100,"height":40}},"motion":"transition"} | [{"type":"await-frame","wait":{"kind":"closing-frame","change":3}}]',
		'panel-measured/stale': 'closing | {} | []',
		'panel-missing':
			'leaving | {"kind":"leaving","motion":"unknown"} | [{"type":"await-frame","wait":{"kind":"closing-frame","change":3}}]',
		'panel-missing/stale': 'closing | {} | []',
		'wait-ended/opening-frame': 'closing | {} | []',
		'wait-ended/entered': 'closing | {} | []',
		'wait-ended/closing-frame': 'closing | {} | []',
		'wait-ended/ending-frame': 'closing | {} | []',
		'wait-ended/exited': 'closing | {} | []',
		'wait-ended/reveal-decision': 'closing | {} | []',
		'wait-ended/reveal-revert': 'closing | {} | []',
		'wait-ended/stale': 'closing | {} | []',
		'content-changed': 'closing | {} | []',
		'content-changed/other': 'closing | {} | []',
		'match-found/other': 'closing | {} | []',
		'wait-interrupted': 'closing | {} | []',
		'wait-interrupted/entered': 'closing | {} | []',
		'wait-interrupted/stale': 'closing | {} | []',
		'natural-measured': 'closing | {} | []',
		'natural-measured/other': 'closing | {} | []',
		'natural-unavailable': 'closing | {} | []',
		destroyed: 'destroyed | {"kind":"destroyed"} | []',
	},
	leaving: {
		initialized: 'leaving | {} | []',
		'initialized/collapsed': 'leaving | {} | []',
		'expanded-input-changed':
			'opening | {"change":4,"kind":"opening","instant":false} | [{"type":"measure-panel","change":4,"purpose":"opening"}]',
		'expanded-input-changed/collapsed': 'leaving | {} | []',
		'expanded-input-changed/unbound': 'leaving | {} | []',
		'trigger-pressed':
			'leaving+proposal | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":true,"reason":"trigger-press","origin":"press","source":"click"}} | [{"type":"announce-change","proposal":5,"expanded":true,"reason":"trigger-press","source":"click"}]',
		'trigger-pressed/disabled': 'leaving | {} | []',
		'trigger-pressed/trigger-disabled': 'leaving | {} | []',
		'program-toggle':
			'leaving+proposal | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":true,"reason":"none","origin":"press","source":"code"}} | [{"type":"announce-change","proposal":5,"expanded":true,"reason":"none","source":"code"}]',
		'program-toggle/disabled': 'leaving | {} | []',
		'trigger-toggle':
			'leaving+proposal | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":true,"reason":"none","origin":"press","source":"code"}} | [{"type":"announce-change","proposal":5,"expanded":true,"reason":"none","source":"code"}]',
		'trigger-toggle/disabled': 'leaving | {} | []',
		'trigger-toggle/trigger-disabled': 'leaving | {} | []',
		'match-found': 'leaving | {} | []',
		'match-found/disabled': 'leaving | {} | []',
		'change-cancelled': 'leaving | {} | []',
		'change-cancelled/stale': 'leaving | {} | []',
		'change-announced': 'leaving | {} | []',
		'change-announced/controlled': 'leaving | {} | []',
		'change-announced/stale': 'leaving | {} | []',
		'panel-attached':
			'leaving | {"panel":{"kind":"attached","panel":"q","id":"custom","hiddenUntilFound":false,"others":[]}} | []',
		'panel-attached/hidden-until-found':
			'leaving~found | {"panel":{"kind":"attached","panel":"q","id":null,"hiddenUntilFound":true,"others":[]}} | [{"type":"warn-kept-mounted"}]',
		'panel-attached/second':
			'leaving | {"panel":{"kind":"attached","panel":"p","id":null,"hiddenUntilFound":false,"others":[{"panel":"q","id":"custom","hiddenUntilFound":false}]}} | [{"type":"report-second-panel","attached":"p","rejected":"q"}]',
		'panel-attached/again':
			'leaving | {"panel":{"kind":"attached","panel":"p","id":"custom","hiddenUntilFound":false,"others":[]}} | []',
		'panel-input-changed':
			'leaving | {"panel":{"kind":"attached","panel":"p","id":"renamed","hiddenUntilFound":false,"others":[]}} | []',
		'panel-input-changed/hidden-until-found':
			'leaving~found | {"panel":{"kind":"attached","panel":"p","id":null,"hiddenUntilFound":true,"others":[]}} | [{"type":"warn-kept-mounted"}]',
		'panel-input-changed/other': 'leaving | {} | []',
		'panel-detached': 'leaving | {"panel":{"kind":"detached"}} | []',
		'panel-detached/other': 'leaving | {} | []',
		'animation-suppressed': 'leaving | {} | []',
		'animation-suppressed/other': 'leaving | {} | []',
		'presence-attached':
			'leaving+queued | {"presence":{"kind":"attached","presence":"s","keepMounted":false,"view":"queued"}} | [{"type":"queue-mount","presence":"s"}]',
		'presence-attached/keep-mounted':
			'leaving+queued | {"presence":{"kind":"attached","presence":"s","keepMounted":true,"view":"queued"}} | [{"type":"queue-mount","presence":"s"}]',
		'presence-input-changed':
			'leaving | {"presence":{"kind":"attached","presence":"r","keepMounted":true,"view":"created"}} | []',
		'presence-input-changed/same': 'leaving | {} | []',
		'presence-input-changed/other': 'leaving | {} | []',
		'presence-detached': 'leaving | {"presence":{"kind":"none"}} | []',
		'presence-detached/other': 'leaving | {} | []',
		'mount-due': 'leaving | {} | []',
		'mount-due/other': 'leaving | {} | []',
		'unmount-due': 'leaving | {} | []',
		'unmount-due/other': 'leaving | {} | []',
		'panel-measured': 'leaving | {} | []',
		'panel-measured/animation': 'leaving | {} | []',
		'panel-measured/none': 'leaving | {} | []',
		'panel-measured/empty': 'leaving | {} | []',
		'panel-measured/held':
			'leaving | {} | [{"type":"restore-styles","panel":"p","styles":[{"property":"justify-content","value":"center","priority":""},{"property":"transition-duration","value":"123ms","priority":""}]}]',
		'panel-measured/stale': 'leaving | {} | []',
		'panel-missing': 'leaving | {} | []',
		'panel-missing/stale': 'leaving | {} | []',
		'wait-ended/opening-frame': 'leaving | {} | []',
		'wait-ended/entered': 'leaving | {} | []',
		'wait-ended/closing-frame':
			'ending/painting | {"kind":"ending","step":"painting"} | [{"type":"await-frame","wait":{"kind":"ending-frame","change":3}}]',
		'wait-ended/ending-frame': 'leaving | {} | []',
		'wait-ended/exited': 'leaving | {} | []',
		'wait-ended/reveal-decision': 'leaving | {} | []',
		'wait-ended/reveal-revert': 'leaving | {} | []',
		'wait-ended/stale': 'leaving | {} | []',
		'content-changed': 'leaving | {} | []',
		'content-changed/other': 'leaving | {} | []',
		'match-found/other': 'leaving | {} | []',
		'wait-interrupted': 'leaving | {} | []',
		'wait-interrupted/entered': 'leaving | {} | []',
		'wait-interrupted/stale': 'leaving | {} | []',
		'natural-measured': 'leaving | {} | []',
		'natural-measured/other': 'leaving | {} | []',
		'natural-unavailable': 'leaving | {} | []',
		destroyed: 'destroyed | {"kind":"destroyed"} | []',
	},
	'ending/painting': {
		initialized: 'ending/painting | {} | []',
		'initialized/collapsed': 'ending/painting | {} | []',
		'expanded-input-changed':
			'opening | {"change":4,"kind":"opening","instant":false} | [{"type":"measure-panel","change":4,"purpose":"opening"}]',
		'expanded-input-changed/collapsed': 'ending/painting | {} | []',
		'expanded-input-changed/unbound': 'ending/painting | {} | []',
		'trigger-pressed':
			'ending/painting+proposal | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":true,"reason":"trigger-press","origin":"press","source":"click"}} | [{"type":"announce-change","proposal":5,"expanded":true,"reason":"trigger-press","source":"click"}]',
		'trigger-pressed/disabled': 'ending/painting | {} | []',
		'trigger-pressed/trigger-disabled': 'ending/painting | {} | []',
		'program-toggle':
			'ending/painting+proposal | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":true,"reason":"none","origin":"press","source":"code"}} | [{"type":"announce-change","proposal":5,"expanded":true,"reason":"none","source":"code"}]',
		'program-toggle/disabled': 'ending/painting | {} | []',
		'trigger-toggle':
			'ending/painting+proposal | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":true,"reason":"none","origin":"press","source":"code"}} | [{"type":"announce-change","proposal":5,"expanded":true,"reason":"none","source":"code"}]',
		'trigger-toggle/disabled': 'ending/painting | {} | []',
		'trigger-toggle/trigger-disabled': 'ending/painting | {} | []',
		'match-found': 'ending/painting | {} | []',
		'match-found/disabled': 'ending/painting | {} | []',
		'change-cancelled': 'ending/painting | {} | []',
		'change-cancelled/stale': 'ending/painting | {} | []',
		'change-announced': 'ending/painting | {} | []',
		'change-announced/controlled': 'ending/painting | {} | []',
		'change-announced/stale': 'ending/painting | {} | []',
		'panel-attached':
			'ending/painting | {"panel":{"kind":"attached","panel":"q","id":"custom","hiddenUntilFound":false,"others":[]}} | []',
		'panel-attached/hidden-until-found':
			'ending/painting~found | {"panel":{"kind":"attached","panel":"q","id":null,"hiddenUntilFound":true,"others":[]}} | [{"type":"warn-kept-mounted"}]',
		'panel-attached/second':
			'ending/painting | {"panel":{"kind":"attached","panel":"p","id":null,"hiddenUntilFound":false,"others":[{"panel":"q","id":"custom","hiddenUntilFound":false}]}} | [{"type":"report-second-panel","attached":"p","rejected":"q"}]',
		'panel-attached/again':
			'ending/painting | {"panel":{"kind":"attached","panel":"p","id":"custom","hiddenUntilFound":false,"others":[]}} | []',
		'panel-input-changed':
			'ending/painting | {"panel":{"kind":"attached","panel":"p","id":"renamed","hiddenUntilFound":false,"others":[]}} | []',
		'panel-input-changed/hidden-until-found':
			'ending/painting~found | {"panel":{"kind":"attached","panel":"p","id":null,"hiddenUntilFound":true,"others":[]}} | [{"type":"warn-kept-mounted"}]',
		'panel-input-changed/other': 'ending/painting | {} | []',
		'panel-detached': 'ending/painting | {"panel":{"kind":"detached"}} | []',
		'panel-detached/other': 'ending/painting | {} | []',
		'animation-suppressed': 'ending/painting | {} | []',
		'animation-suppressed/other': 'ending/painting | {} | []',
		'presence-attached':
			'ending/painting+queued | {"presence":{"kind":"attached","presence":"s","keepMounted":false,"view":"queued"}} | [{"type":"queue-mount","presence":"s"}]',
		'presence-attached/keep-mounted':
			'ending/painting+queued | {"presence":{"kind":"attached","presence":"s","keepMounted":true,"view":"queued"}} | [{"type":"queue-mount","presence":"s"}]',
		'presence-input-changed':
			'ending/painting | {"presence":{"kind":"attached","presence":"r","keepMounted":true,"view":"created"}} | []',
		'presence-input-changed/same': 'ending/painting | {} | []',
		'presence-input-changed/other': 'ending/painting | {} | []',
		'presence-detached': 'ending/painting | {"presence":{"kind":"none"}} | []',
		'presence-detached/other': 'ending/painting | {} | []',
		'mount-due': 'ending/painting | {} | []',
		'mount-due/other': 'ending/painting | {} | []',
		'unmount-due': 'ending/painting | {} | []',
		'unmount-due/other': 'ending/painting | {} | []',
		'panel-measured': 'ending/painting | {} | []',
		'panel-measured/animation': 'ending/painting | {} | []',
		'panel-measured/none': 'ending/painting | {} | []',
		'panel-measured/empty': 'ending/painting | {} | []',
		'panel-measured/held':
			'ending/painting | {} | [{"type":"restore-styles","panel":"p","styles":[{"property":"justify-content","value":"center","priority":""},{"property":"transition-duration","value":"123ms","priority":""}]}]',
		'panel-measured/stale': 'ending/painting | {} | []',
		'panel-missing': 'ending/painting | {} | []',
		'panel-missing/stale': 'ending/painting | {} | []',
		'wait-ended/opening-frame': 'ending/painting | {} | []',
		'wait-ended/entered': 'ending/painting | {} | []',
		'wait-ended/closing-frame': 'ending/painting | {} | []',
		'wait-ended/ending-frame':
			'ending/animating | {"step":"animating"} | [{"type":"await-animations","wait":{"kind":"exited","change":3}}]',
		'wait-ended/exited': 'ending/painting | {} | []',
		'wait-ended/reveal-decision': 'ending/painting | {} | []',
		'wait-ended/reveal-revert': 'ending/painting | {} | []',
		'wait-ended/stale': 'ending/painting | {} | []',
		'content-changed': 'ending/painting | {} | []',
		'content-changed/other': 'ending/painting | {} | []',
		'match-found/other': 'ending/painting | {} | []',
		'wait-interrupted': 'ending/painting | {} | []',
		'wait-interrupted/entered': 'ending/painting | {} | []',
		'wait-interrupted/stale': 'ending/painting | {} | []',
		'natural-measured': 'ending/painting | {} | []',
		'natural-measured/other': 'ending/painting | {} | []',
		'natural-unavailable': 'ending/painting | {} | []',
		destroyed: 'destroyed | {"kind":"destroyed"} | []',
	},
	'ending/animating': {
		initialized: 'ending/animating | {} | []',
		'initialized/collapsed': 'ending/animating | {} | []',
		'expanded-input-changed':
			'opening | {"change":4,"kind":"opening","instant":false} | [{"type":"measure-panel","change":4,"purpose":"opening"}]',
		'expanded-input-changed/collapsed': 'ending/animating | {} | []',
		'expanded-input-changed/unbound': 'ending/animating | {} | []',
		'trigger-pressed':
			'ending/animating+proposal | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":true,"reason":"trigger-press","origin":"press","source":"click"}} | [{"type":"announce-change","proposal":5,"expanded":true,"reason":"trigger-press","source":"click"}]',
		'trigger-pressed/disabled': 'ending/animating | {} | []',
		'trigger-pressed/trigger-disabled': 'ending/animating | {} | []',
		'program-toggle':
			'ending/animating+proposal | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":true,"reason":"none","origin":"press","source":"code"}} | [{"type":"announce-change","proposal":5,"expanded":true,"reason":"none","source":"code"}]',
		'program-toggle/disabled': 'ending/animating | {} | []',
		'trigger-toggle':
			'ending/animating+proposal | {"announced":6,"proposal":{"kind":"pending","id":5,"expanded":true,"reason":"none","origin":"press","source":"code"}} | [{"type":"announce-change","proposal":5,"expanded":true,"reason":"none","source":"code"}]',
		'trigger-toggle/disabled': 'ending/animating | {} | []',
		'trigger-toggle/trigger-disabled': 'ending/animating | {} | []',
		'match-found': 'ending/animating | {} | []',
		'match-found/disabled': 'ending/animating | {} | []',
		'change-cancelled': 'ending/animating | {} | []',
		'change-cancelled/stale': 'ending/animating | {} | []',
		'change-announced': 'ending/animating | {} | []',
		'change-announced/controlled': 'ending/animating | {} | []',
		'change-announced/stale': 'ending/animating | {} | []',
		'panel-attached':
			'ending/animating | {"panel":{"kind":"attached","panel":"q","id":"custom","hiddenUntilFound":false,"others":[]}} | []',
		'panel-attached/hidden-until-found':
			'ending/animating~found | {"panel":{"kind":"attached","panel":"q","id":null,"hiddenUntilFound":true,"others":[]}} | [{"type":"warn-kept-mounted"}]',
		'panel-attached/second':
			'ending/animating | {"panel":{"kind":"attached","panel":"p","id":null,"hiddenUntilFound":false,"others":[{"panel":"q","id":"custom","hiddenUntilFound":false}]}} | [{"type":"report-second-panel","attached":"p","rejected":"q"}]',
		'panel-attached/again':
			'ending/animating | {"panel":{"kind":"attached","panel":"p","id":"custom","hiddenUntilFound":false,"others":[]}} | []',
		'panel-input-changed':
			'ending/animating | {"panel":{"kind":"attached","panel":"p","id":"renamed","hiddenUntilFound":false,"others":[]}} | []',
		'panel-input-changed/hidden-until-found':
			'ending/animating~found | {"panel":{"kind":"attached","panel":"p","id":null,"hiddenUntilFound":true,"others":[]}} | [{"type":"warn-kept-mounted"}]',
		'panel-input-changed/other': 'ending/animating | {} | []',
		'panel-detached': 'ending/animating | {"panel":{"kind":"detached"}} | []',
		'panel-detached/other': 'ending/animating | {} | []',
		'animation-suppressed': 'ending/animating | {} | []',
		'animation-suppressed/other': 'ending/animating | {} | []',
		'presence-attached':
			'ending/animating+queued | {"presence":{"kind":"attached","presence":"s","keepMounted":false,"view":"queued"}} | [{"type":"queue-mount","presence":"s"}]',
		'presence-attached/keep-mounted':
			'ending/animating+queued | {"presence":{"kind":"attached","presence":"s","keepMounted":true,"view":"queued"}} | [{"type":"queue-mount","presence":"s"}]',
		'presence-input-changed':
			'ending/animating | {"presence":{"kind":"attached","presence":"r","keepMounted":true,"view":"created"}} | []',
		'presence-input-changed/same': 'ending/animating | {} | []',
		'presence-input-changed/other': 'ending/animating | {} | []',
		'presence-detached': 'ending/animating | {"presence":{"kind":"none"}} | []',
		'presence-detached/other': 'ending/animating | {} | []',
		'mount-due': 'ending/animating | {} | []',
		'mount-due/other': 'ending/animating | {} | []',
		'unmount-due': 'ending/animating | {} | []',
		'unmount-due/other': 'ending/animating | {} | []',
		'panel-measured': 'ending/animating | {} | []',
		'panel-measured/animation': 'ending/animating | {} | []',
		'panel-measured/none': 'ending/animating | {} | []',
		'panel-measured/empty': 'ending/animating | {} | []',
		'panel-measured/held':
			'ending/animating | {} | [{"type":"restore-styles","panel":"p","styles":[{"property":"justify-content","value":"center","priority":""},{"property":"transition-duration","value":"123ms","priority":""}]}]',
		'panel-measured/stale': 'ending/animating | {} | []',
		'panel-missing': 'ending/animating | {} | []',
		'panel-missing/stale': 'ending/animating | {} | []',
		'wait-ended/opening-frame': 'ending/animating | {} | []',
		'wait-ended/entered': 'ending/animating | {} | []',
		'wait-ended/closing-frame': 'ending/animating | {} | []',
		'wait-ended/ending-frame': 'ending/animating | {} | []',
		'wait-ended/exited':
			'closed+removing | {"presence":{"kind":"attached","presence":"r","keepMounted":false,"view":"removing"},"kind":"closed","reveal":{"kind":"none"}} | [{"type":"queue-unmount","presence":"r"}]',
		'wait-ended/reveal-decision': 'ending/animating | {} | []',
		'wait-ended/reveal-revert': 'ending/animating | {} | []',
		'wait-ended/stale': 'ending/animating | {} | []',
		'content-changed': 'ending/animating | {} | []',
		'content-changed/other': 'ending/animating | {} | []',
		'match-found/other': 'ending/animating | {} | []',
		'wait-interrupted': 'ending/animating | {} | [{"type":"await-animations","wait":{"kind":"exited","change":3}}]',
		'wait-interrupted/entered': 'ending/animating | {} | []',
		'wait-interrupted/stale': 'ending/animating | {} | []',
		'natural-measured': 'ending/animating | {} | []',
		'natural-measured/other': 'ending/animating | {} | []',
		'natural-unavailable': 'ending/animating | {} | []',
		destroyed: 'destroyed | {"kind":"destroyed"} | []',
	},
	destroyed: {
		initialized: 'destroyed | {} | []',
		'initialized/collapsed': 'destroyed | {} | []',
		'expanded-input-changed': 'destroyed | {} | []',
		'expanded-input-changed/collapsed': 'destroyed | {} | []',
		'expanded-input-changed/unbound': 'destroyed | {} | []',
		'trigger-pressed': 'destroyed | {} | []',
		'trigger-pressed/disabled': 'destroyed | {} | []',
		'trigger-pressed/trigger-disabled': 'destroyed | {} | []',
		'program-toggle': 'destroyed | {} | []',
		'program-toggle/disabled': 'destroyed | {} | []',
		'trigger-toggle': 'destroyed | {} | []',
		'trigger-toggle/disabled': 'destroyed | {} | []',
		'trigger-toggle/trigger-disabled': 'destroyed | {} | []',
		'match-found': 'destroyed | {} | []',
		'match-found/disabled': 'destroyed | {} | []',
		'change-cancelled': 'destroyed | {} | []',
		'change-cancelled/stale': 'destroyed | {} | []',
		'change-announced': 'destroyed | {} | []',
		'change-announced/controlled': 'destroyed | {} | []',
		'change-announced/stale': 'destroyed | {} | []',
		'panel-attached': 'destroyed | {} | []',
		'panel-attached/hidden-until-found': 'destroyed | {} | []',
		'panel-attached/second': 'destroyed | {} | []',
		'panel-attached/again': 'destroyed | {} | []',
		'panel-input-changed': 'destroyed | {} | []',
		'panel-input-changed/hidden-until-found': 'destroyed | {} | []',
		'panel-input-changed/other': 'destroyed | {} | []',
		'panel-detached': 'destroyed | {} | []',
		'panel-detached/other': 'destroyed | {} | []',
		'animation-suppressed': 'destroyed | {} | []',
		'animation-suppressed/other': 'destroyed | {} | []',
		'presence-attached': 'destroyed | {} | []',
		'presence-attached/keep-mounted': 'destroyed | {} | []',
		'presence-input-changed': 'destroyed | {} | []',
		'presence-input-changed/same': 'destroyed | {} | []',
		'presence-input-changed/other': 'destroyed | {} | []',
		'presence-detached': 'destroyed | {} | []',
		'presence-detached/other': 'destroyed | {} | []',
		'mount-due': 'destroyed | {} | []',
		'mount-due/other': 'destroyed | {} | []',
		'unmount-due': 'destroyed | {} | []',
		'unmount-due/other': 'destroyed | {} | []',
		'panel-measured': 'destroyed | {} | []',
		'panel-measured/animation': 'destroyed | {} | []',
		'panel-measured/none': 'destroyed | {} | []',
		'panel-measured/empty': 'destroyed | {} | []',
		'panel-measured/held': 'destroyed | {} | []',
		'panel-measured/stale': 'destroyed | {} | []',
		'panel-missing': 'destroyed | {} | []',
		'panel-missing/stale': 'destroyed | {} | []',
		'wait-ended/opening-frame': 'destroyed | {} | []',
		'wait-ended/entered': 'destroyed | {} | []',
		'wait-ended/closing-frame': 'destroyed | {} | []',
		'wait-ended/ending-frame': 'destroyed | {} | []',
		'wait-ended/exited': 'destroyed | {} | []',
		'wait-ended/reveal-decision': 'destroyed | {} | []',
		'wait-ended/reveal-revert': 'destroyed | {} | []',
		'wait-ended/stale': 'destroyed | {} | []',
		'content-changed': 'destroyed | {} | []',
		'content-changed/other': 'destroyed | {} | []',
		'match-found/other': 'destroyed | {} | []',
		'wait-interrupted': 'destroyed | {} | []',
		'wait-interrupted/entered': 'destroyed | {} | []',
		'wait-interrupted/stale': 'destroyed | {} | []',
		'natural-measured': 'destroyed | {} | []',
		'natural-measured/other': 'destroyed | {} | []',
		'natural-unavailable': 'destroyed | {} | []',
		destroyed: 'destroyed | {} | []',
	},
};

function declared(modelSource: string, union: string, discriminant: string): string[] {
	const start = modelSource.search(new RegExp(`export type ${union}\\b`));
	if (start === -1) throw new Error(`${union} is not declared in brn-collapsible-model.ts`);
	const end = modelSource.indexOf('\n\n', start);
	const block = modelSource.slice(start, end === -1 ? undefined : end);
	const found = [...block.matchAll(new RegExp(`\\b${discriminant}: '([^']+)'`, 'g'))].map((match) => match[1] ?? '');
	return [...new Set(found)].sort();
}

function literals(modelSource: string, alias: string): string[] {
	const line = modelSource.split('\n').find((candidate) => candidate.startsWith(`export type ${alias} =`));
	if (line === undefined) throw new Error(`${alias} is not declared in the file that was read`);
	return [...line.matchAll(/'([a-z-]+)'/g)].map((match) => match[1] ?? '').sort();
}

function typeOf(column: string): string {
	return column.split('/')[0] ?? column;
}

function kindOf(row: string): string {
	return row.split(/[/~+]/)[0] ?? row;
}

function run(state: TestState, events: readonly TestEvent[]): TestState {
	return events.reduce((current, event) => nextBrnCollapsibleState(current, event, context).state, state);
}

describe('collapsible transition table', () => {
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
		let phaseKinds: string[] = [];
		let stateKinds: string[] = [];
		let revealKinds: string[] = [];
		let proposalKinds: string[] = [];
		let endingSteps: string[] = [];
		let creations: string[] = [];
		let eventTypes: string[] = [];
		let waitKinds: string[] = [];

		it('reads the declared kinds and event types', async () => {
			const source = await commands.readFile('collapsible-next/src/lib/model/brn-collapsible-model.ts');
			phaseKinds = declared(source, 'BrnCollapsiblePhase', 'kind');
			stateKinds = declared(source, 'BrnCollapsibleState', 'kind');
			revealKinds = declared(source, 'BrnCollapsibleReveal', 'kind');
			proposalKinds = declared(source, 'BrnCollapsibleProposal', 'kind');
			endingSteps = literals(source, 'BrnCollapsibleEndingStep');
			const shared = await commands.readFile('core/pure/src/view-creation.ts');
			creations = [...literals(shared, 'BrnViewCreation'), ...literals(source, 'BrnCollapsibleView')].sort();
			eventTypes = declared(source, 'BrnCollapsibleEvent', 'type');
			waitKinds = ['BrnCollapsibleFrameWait', 'BrnCollapsibleAnimationsWait', 'BrnCollapsibleDelayWait']
				.flatMap((name) => literals(source, name))
				.sort();
			expect(eventTypes.length).toBeGreaterThan(0);
			expect(waitKinds.length).toBeGreaterThan(0);
		});

		it('has a row for every state kind, every reveal kind, every ending step and a pending proposal', () => {
			const rows = Object.keys(table);
			expect([...new Set(rows.map(kindOf))].sort()).toEqual([...phaseKinds, ...stateKinds].sort());
			expect(stateKinds).toEqual(['destroyed']);
			expect(revealKinds).toEqual(['deciding', 'none', 'reverting']);
			for (const reveal of revealKinds.filter((kind) => kind !== 'none')) {
				expect(rows.some((row) => row.startsWith(`closed/${reveal}`))).toBe(true);
			}
			expect(endingSteps).toEqual(['animating', 'painting']);
			for (const step of endingSteps) expect(rows).toContain(`ending/${step}`);
			expect(proposalKinds).toEqual(['none', 'pending']);
			expect(rows.some((row) => row.endsWith('+proposal'))).toBe(true);
			expect(creations).toEqual(['absent', 'created', 'queued', 'removing']);
			const mounts = Object.values(starts).flatMap((state) =>
				state.kind !== 'destroyed' && state.presence.kind === 'attached' ? [state.presence.view] : [],
			);
			expect([...new Set(mounts)].sort()).toEqual(creations);
		});

		it('has a representative state of the right kind for every row', () => {
			expect(Object.entries(starts).map(([row, state]) => [row, rowOf(state)])).toEqual(
				Object.keys(starts).map((row) => [row, row]),
			);
		});

		it('has a column for every event type and every wait kind, and every row has every column', () => {
			expect([...new Set(Object.keys(columns).map(typeOf))].sort()).toEqual(eventTypes);
			expect(Object.entries(columns).map(([column, sent]) => [column, sent.event.type])).toEqual(
				Object.keys(columns).map((column) => [column, typeOf(column)]),
			);
			for (const wait of waitKinds) expect(Object.keys(columns)).toContain(`wait-ended/${wait}`);
			for (const row of Object.keys(table) as Row[]) expect(Object.keys(table[row])).toEqual(Object.keys(columns));
		});
	});
});

describe('collapsible model, waits', () => {
	test('settles at once when no frame can be awaited: a refused frame wait ends the wait', () => {
		const refused = (kind: 'opening-frame' | 'ending-frame') =>
			brnCollapsibleWaitEndEvent({ command: 'after-frame', token: { kind, change: CHANGE }, outcome: 'refused' });
		expect(refused('opening-frame')).toEqual({ type: 'wait-ended', wait: { kind: 'opening-frame', change: CHANGE } });
		expect(rowOf(nextBrnCollapsibleState(starts.entering, refused('opening-frame'), context).state)).toBe('settling');
		expect(rowOf(nextBrnCollapsibleState(starts['ending/painting'], refused('ending-frame'), context).state)).toBe(
			'ending/animating',
		);
	});

	test('ends an animation wait as completed or interrupted', () => {
		const token = { kind: 'exited', change: CHANGE } as const;
		expect(
			(['completed', 'interrupted'] as const).map(
				(outcome) => brnCollapsibleWaitEndEvent({ command: 'after-animations', token, outcome }).type,
			),
		).toEqual(['wait-ended', 'wait-interrupted']);
	});
});

describe('collapsible model', () => {
	const initial: TestState = brnInitialCollapsibleState();
	const attached: TestEvent = { type: 'panel-attached', panel: PANEL, id: null, hiddenUntilFound: false };
	const measured: TestEvent = {
		type: 'panel-measured',
		panel: PANEL,
		change: 1,
		measurement: { motion: 'transition', size: SIZE, held: [], override: null },
	};

	test('starts closed, unmounted and hidden, with no size', () => {
		expect(brnCollapsibleExpanded(initial)).toBe(false);
		expect(brnCollapsibleStatus(initial)).toBe('unmounted');
		expect(brnCollapsibleHidden(run(initial, [attached]))).toBe('');
		expect(brnCollapsiblePanelHeight(initial)).toBe('auto');
		expect(brnCollapsiblePanelWidth(initial)).toBe('auto');
	});

	test('an open walks starting, then idle with a measured size, then auto', () => {
		const pressed = run(initial, [attached, { type: 'trigger-pressed', source: 'click', triggerDisabled: false }]);
		expect(brnCollapsibleExpanded(pressed)).toBe(false);
		const opening = run(pressed, [{ type: 'change-announced', proposal: 0 }]);
		expect(brnCollapsibleExpanded(opening)).toBe(true);
		expect(brnCollapsibleStartingStyle(opening)).toBe(true);
		expect(brnCollapsibleEntering(opening)).toBe(true);
		const entering = run(opening, [measured]);
		expect(brnCollapsibleStartingStyle(entering)).toBe(true);
		expect(brnCollapsiblePanelHeight(entering)).toBe('40px');
		expect(brnCollapsiblePanelWidth(entering)).toBe('100px');
		const settling = run(entering, [{ type: 'wait-ended', wait: { kind: 'opening-frame', change: 1 } }]);
		expect(brnCollapsibleStartingStyle(settling)).toBe(false);
		expect(brnCollapsiblePanelHeight(settling)).toBe('40px');
		const open = run(settling, [{ type: 'wait-ended', wait: { kind: 'entered', change: 1 } }]);
		expect(brnCollapsiblePanelHeight(open)).toBe('auto');
		expect(brnCollapsibleEntering(open)).toBe(false);
		expect(rowOf(open)).toBe('open');
	});

	test('a close keeps the measured size through the ending phase and ends hidden', () => {
		const open = run(initial, [attached, { type: 'initialized', expanded: true }]);
		expect(rowOf(open)).toBe('open/suppressed');
		const closing = run(open, [{ type: 'expanded-input-changed', expanded: false }]);
		expect(brnCollapsibleExpanded(closing)).toBe(false);
		expect(brnCollapsibleHidden(closing)).toBe(null);
		expect(brnCollapsibleExiting(closing)).toBe(true);
		const leaving = run(closing, [measured]);
		expect(brnCollapsibleEndingStyle(leaving)).toBe(false);
		expect(brnCollapsiblePanelHeight(leaving)).toBe('40px');
		const ending = run(leaving, [{ type: 'wait-ended', wait: { kind: 'closing-frame', change: 1 } }]);
		expect(brnCollapsibleEndingStyle(ending)).toBe(true);
		expect(brnCollapsiblePanelHeight(ending)).toBe('40px');
		const closed = run(ending, [
			{ type: 'wait-ended', wait: { kind: 'ending-frame', change: 1 } },
			{ type: 'wait-ended', wait: { kind: 'exited', change: 1 } },
		]);
		expect(brnCollapsibleHidden(closed)).toBe('');
		expect(brnCollapsiblePanelHeight(closed)).toBe('auto');
	});

	test('a wait of an earlier change is ignored after the panel reopened', () => {
		const ending: TestState = starts['ending/animating'];
		const reopened = run(ending, [{ type: 'expanded-input-changed', expanded: true }]);
		const late = run(reopened, [{ type: 'wait-ended', wait: { kind: 'exited', change: CHANGE } }]);
		expect(late).toEqual(reopened);
		expect(brnCollapsibleExpanded(late)).toBe(true);
	});

	test('a panel found in page keeps its starting style while closed, unless it animates with keyframes', () => {
		const found: TestState = starts['closed~found'];
		expect(brnCollapsibleHidden(found)).toBe('until-found');
		expect(brnCollapsibleStartingStyle(found)).toBe(true);
		const keyframes: TestState = { ...starts['closed~found'], motion: 'animation' };
		expect(brnCollapsibleStartingStyle(keyframes)).toBe(false);
	});

	test('the duration replaced for a found panel is restored when it closes', () => {
		const revealed = run(starts['closed~found+proposal'], [
			{ type: 'change-announced', proposal: 5 },
			{
				type: 'panel-measured',
				panel: PANEL,
				change: CHANGE + 1,
				measurement: { motion: 'transition', size: SIZE, held: [], override: OVERRIDE },
			},
			{ type: 'wait-ended', wait: { kind: 'entered', change: CHANGE + 1 } },
		]);
		expect(rowOf(revealed)).toBe('open~found');
		const step = nextBrnCollapsibleState(revealed, { type: 'expanded-input-changed', expanded: false }, context);
		expect(step.commands[0]).toEqual({ type: 'restore-styles', panel: PANEL, styles: [OVERRIDE] });
	});

	test('an initially open panel has its animation suppressed when it attaches, and gets it back when it closes', () => {
		const open = nextBrnCollapsibleState(run(initial, [{ type: 'initialized', expanded: true }]), attached, context);
		expect(open.commands).toEqual([{ type: 'suppress-animation', panel: PANEL }]);
		const suppressed = run(open.state, [{ type: 'animation-suppressed', panel: PANEL, restore: SUPPRESSED }]);
		const closing = nextBrnCollapsibleState(suppressed, { type: 'expanded-input-changed', expanded: false }, context);
		expect(closing.commands[0]).toEqual({ type: 'restore-styles', panel: PANEL, styles: [SUPPRESSED] });
		const reopened = run(closing.state, [
			{
				type: 'panel-measured',
				panel: PANEL,
				change: 1,
				measurement: { motion: 'none', size: SIZE, held: [], override: null },
			},
			{ type: 'expanded-input-changed', expanded: true },
			{ type: 'panel-detached', panel: PANEL },
		]);
		expect(nextBrnCollapsibleState(reopened, attached, context).commands).toEqual([]);
	});

	test('a measurement that arrives after the panel moved on gives its inline styles back', () => {
		const stale = nextBrnCollapsibleState(
			starts.closing,
			{
				type: 'panel-measured',
				panel: PANEL,
				change: CHANGE - 1,
				measurement: { motion: 'transition', size: SIZE, held: [SUPPRESSED], override: OVERRIDE },
			},
			context,
		);
		expect(stale.state).toEqual(starts.closing);
		expect(stale.commands).toEqual([{ type: 'restore-styles', panel: PANEL, styles: [SUPPRESSED, OVERRIDE] }]);
	});

	test('the natural size is measured only at rest, so a running transition is never touched', () => {
		const changed: TestEvent = { type: 'content-changed', panel: PANEL };
		for (const row of ['opening', 'entering', 'settling', 'closing', 'leaving'] as const) {
			expect(nextBrnCollapsibleState(starts[row], changed, context).commands).toEqual([]);
		}
		expect(nextBrnCollapsibleState(starts.open, changed, context).commands).toEqual([
			{ type: 'measure-natural', panel: PANEL },
		]);
		const entered = nextBrnCollapsibleState(
			starts.settling,
			{ type: 'wait-ended', wait: { kind: 'entered', change: CHANGE } },
			context,
		);
		expect(entered.commands).toEqual([{ type: 'measure-natural', panel: PANEL }]);
	});

	test('an interrupted animation wait is asked for again only while the panel still waits for it', () => {
		const wait = { kind: 'exited', change: CHANGE } as const;
		const interrupted: TestEvent = { type: 'wait-interrupted', wait };
		expect(nextBrnCollapsibleState(starts['ending/animating'], interrupted, context).commands).toEqual([
			{ type: 'await-animations', wait },
		]);
		expect(nextBrnCollapsibleState(starts.open, interrupted, context).commands).toEqual([]);
	});

	test('a reveal starts its own change, so a wait of an earlier reveal is ignored', () => {
		const first = run(starts['closed~found'], [
			{ type: 'match-found', panel: PANEL, source: 'beforematch' },
			{ type: 'change-cancelled', proposal: 5 },
		]);
		expect(rowOf(first)).toBe('closed/deciding~found');
		const late = run(first, [{ type: 'wait-ended', wait: { kind: 'reveal-decision', change: CHANGE } }]);
		expect(late).toEqual(first);
		expect(brnCollapsibleHidden(first)).toBe(null);
	});

	test('the presence template is mounted and unmounted once, when the model wants a change', () => {
		const press: TestEvent = { type: 'expanded-input-changed', expanded: true };
		const opened = nextBrnCollapsibleState(starts.closed, press, context);
		expect(opened.commands[0]).toEqual({ type: 'queue-mount', presence: PRESENCE });
		const due: TestEvent = { type: 'mount-due', presence: PRESENCE };
		const mounted = nextBrnCollapsibleState(opened.state, due, context);
		expect(mounted.commands).toEqual([{ type: 'mount-panel', presence: PRESENCE }]);
		expect(nextBrnCollapsibleState(mounted.state, due, context).commands).toEqual([]);
		const reopened = nextBrnCollapsibleState(starts.leaving, press, context);
		expect(reopened.commands.map((command) => command.type)).toEqual(['measure-panel']);
		const rested = nextBrnCollapsibleState(
			starts['ending/animating'],
			{ type: 'wait-ended', wait: { kind: 'exited', change: CHANGE } },
			context,
		);
		expect(rested.commands).toEqual([{ type: 'queue-unmount', presence: PRESENCE }]);
		const removed: TestEvent = { type: 'unmount-due', presence: PRESENCE };
		const gone = nextBrnCollapsibleState(rested.state, removed, context);
		expect(gone.commands).toEqual([{ type: 'unmount-panel', presence: PRESENCE }]);
		expect(nextBrnCollapsibleState(gone.state, removed, context).commands).toEqual([]);
		const kept = nextBrnCollapsibleState(
			starts.closed,
			{ type: 'presence-input-changed', presence: PRESENCE, keepMounted: true },
			context,
		);
		expect(kept.commands).toEqual([{ type: 'queue-mount', presence: PRESENCE }]);
		expect(nextBrnCollapsibleState(kept.state, due, context).commands).toEqual([
			{ type: 'mount-panel', presence: PRESENCE },
		]);
		expect(nextBrnCollapsibleState(kept.state, { type: 'content-changed', panel: PANEL }, context).commands).toEqual(
			[],
		);
	});

	test('a mount that is due is made in every phase, and a due mount is never asked for again', () => {
		for (const state of Object.values<TestState>(starts)) {
			if (state.kind === 'destroyed' || state.presence.kind !== 'attached') continue;
			const waiting: TestState = { ...state, presence: { ...state.presence, keepMounted: true, view: 'queued' } };
			const step = nextBrnCollapsibleState(waiting, { type: 'mount-due', presence: PRESENCE }, context);
			expect(step.commands).toEqual([{ type: 'mount-panel', presence: PRESENCE }]);
			expect(rowOf(step.state)).toBe(rowOf(waiting).replace('+queued', ''));
			const asked = nextBrnCollapsibleState(waiting, { type: 'content-changed', panel: 'q' }, context);
			expect(asked).toEqual({ state: waiting, commands: [] });
		}
	});

	test('a mount that is no longer wanted when it is due creates nothing, and leaves nothing to remove', () => {
		const due: TestEvent = { type: 'mount-due', presence: PRESENCE };
		const keep = (keepMounted: boolean): TestEvent => ({
			type: 'presence-input-changed',
			presence: PRESENCE,
			keepMounted,
		});
		const asked = nextBrnCollapsibleState(starts.closed, keep(true), context);
		const dropped = nextBrnCollapsibleState(asked.state, keep(false), context);
		expect(dropped.commands).toEqual([]);
		expect(nextBrnCollapsibleState(dropped.state, due, context)).toEqual({ state: dropped.state, commands: [] });
		const again = nextBrnCollapsibleState(dropped.state, keep(true), context);
		const first = nextBrnCollapsibleState(again.state, due, context);
		expect(first.commands).toEqual([{ type: 'mount-panel', presence: PRESENCE }]);
		expect(nextBrnCollapsibleState(first.state, due, context).commands).toEqual([]);
	});

	test('a panel that is wanted again before it is removed stays, and nothing is created', () => {
		const press: TestEvent = { type: 'expanded-input-changed', expanded: true };
		const opened = nextBrnCollapsibleState(starts['closed+removing'], press, context);
		expect(opened.commands.map((command) => command.type)).toEqual(['measure-panel']);
		const due: TestEvent = { type: 'unmount-due', presence: PRESENCE };
		expect(nextBrnCollapsibleState(opened.state, due, context)).toEqual({ state: opened.state, commands: [] });
	});

	test('a second panel waits, and becomes the panel when the first one detaches', () => {
		const second: TestEvent = { type: 'panel-attached', panel: 'q', id: 'second', hiddenUntilFound: false };
		const both = nextBrnCollapsibleState(starts.open, second, context);
		expect(both.commands).toEqual([{ type: 'report-second-panel', attached: PANEL, rejected: 'q' }]);
		expect(brnCollapsibleControls(both.state, 'generated')).toBe('generated');
		const ignored = nextBrnCollapsibleState(both.state, { type: 'content-changed', panel: 'q' }, context);
		expect(ignored.commands).toEqual([]);
		const promoted = run(both.state, [{ type: 'panel-detached', panel: PANEL }]);
		expect(brnCollapsibleControls(promoted, 'generated')).toBe('second');
		const gone = run(both.state, [
			{ type: 'panel-detached', panel: 'q' },
			{ type: 'panel-detached', panel: PANEL },
		]);
		expect(brnCollapsibleControls(gone, 'generated')).toBe(null);
	});

	test('a panel that attached before the collapsible was initialized open still has its animation suppressed', () => {
		const step = nextBrnCollapsibleState(run(initial, [attached]), { type: 'initialized', expanded: true }, context);
		expect(step.commands).toEqual([{ type: 'suppress-animation', panel: PANEL }]);
	});

	test('the trigger controls the panel only while open and while a panel is registered', () => {
		expect(brnCollapsibleControls(starts.closed, 'generated')).toBe(null);
		expect(brnCollapsibleControls(starts.open, 'generated')).toBe('generated');
		const named = run(starts.open, [
			{ type: 'panel-input-changed', panel: PANEL, id: 'custom', hiddenUntilFound: false },
		]);
		expect(brnCollapsibleControls(named, 'generated')).toBe('custom');
		const removed = run(named, [{ type: 'panel-detached', panel: PANEL }]);
		expect(brnCollapsibleControls(removed, 'generated')).toBe(null);
		const back = run(removed, [{ type: 'panel-attached', panel: PANEL, id: null, hiddenUntilFound: false }]);
		expect(brnCollapsibleControls(back, 'generated')).toBe('generated');
		expect(brnCollapsibleControls(run(initial, [{ type: 'initialized', expanded: true }]), 'generated')).toBe(
			'generated',
		);
	});
});
