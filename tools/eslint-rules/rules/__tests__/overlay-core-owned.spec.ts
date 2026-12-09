import { RULE_NAME, rule } from '../overlay-core-owned';
import { run } from './tester';

const options = [
	{
		names: ['BrnTimeExecutor', 'BrnTimeEnded', 'BrnOrientation', 'BrnTextDirection', 'brnTimeStart'],
		importFrom: '@spartan-ng/brain/core',
		home: ['/libs/brain/core/src/'],
		formerHomes: ['/libs/brain/popover-next/src/lib/brn-popover-time-executor$'],
	},
] as const;

const tabs = '/repo/libs/brain/tabs-next/src/lib/brn-tabs.ts';
const core = '/repo/libs/brain/core/src/time/brn-time-executor.ts';

run(RULE_NAME, rule, {
	valid: [
		{ code: "import { BrnTimeExecutor } from '@spartan-ng/brain/core';", options, filename: tabs },
		{
			code: "import type { BrnOrientation, BrnTextDirection } from '@spartan-ng/brain/core';",
			options,
			filename: tabs,
		},
		{ code: "import { BrnPopover } from '@spartan-ng/brain/popover-next';", options, filename: tabs },
		{ code: "import { BrnTabsList } from './brn-tabs-list';", options, filename: tabs },
		{ code: "import * as popover from '@spartan-ng/brain/popover-next';", options, filename: tabs },
		{ code: 'export type BrnTabsOrientation = BrnOrientation;', options, filename: tabs },
		{ code: "import { brnTimeStart } from './brn-time';", options, filename: core },
		{ code: "import type { BrnMs } from '../helpers/brn-units';", options, filename: core },
		{
			code: "export type BrnOrientation = 'horizontal' | 'vertical';",
			options,
			filename: '/repo/libs/brain/core/src/helpers/orientation.ts',
		},
		{ code: 'export class BrnTimeExecutor {}', options, filename: core },
		{ code: "export { BrnTimeExecutor } from '@spartan-ng/brain/core';", options, filename: tabs },
		{ code: "const orientation: BrnOrientation = 'vertical';", options, filename: tabs },
		{ code: "type Timer = import('@spartan-ng/brain/core').BrnTimeExecutor<number>;", options, filename: tabs },
		{ code: "type Other = import('@spartan-ng/brain/popover-next').BrnPopover;", options, filename: tabs },
		{ code: "export * from './lib/brn-tabs';", options, filename: '/repo/libs/brain/tabs-next/src/index.ts' },
		{ code: "export * from './time/brn-time-executor';", options, filename: '/repo/libs/brain/core/src/index.ts' },
	],
	invalid: [
		{
			code: "import { BrnTimeExecutor } from '@spartan-ng/brain/popover-next';",
			options,
			filename: tabs,
			errors: [
				{
					messageId: 'importedElsewhere',
					data: {
						name: 'BrnTimeExecutor',
						importFrom: '@spartan-ng/brain/core',
						source: '@spartan-ng/brain/popover-next',
					},
				},
			],
		},
		{
			code: "import type { BrnOrientation, BrnResizableState } from '@spartan-ng/brain/resizable-next';",
			options,
			filename: tabs,
			errors: [{ messageId: 'importedElsewhere' }],
		},
		{
			code: "import { type BrnTimeEnded as Ended, BrnTimeExecutor } from '../../popover-next/src/lib/brn-popover-time-executor';",
			options,
			filename: tabs,
			errors: [{ messageId: 'importedElsewhere' }, { messageId: 'importedElsewhere' }],
		},
		{
			code: "import type { BrnOrientation } from './model/brn-resizable-model';",
			options,
			filename: '/repo/libs/brain/resizable-next/src/lib/brn-resizable-group.ts',
			errors: [{ messageId: 'importedElsewhere' }],
		},
		{
			code: "export { BrnTimeExecutor, type BrnTimeEnded } from './lib/brn-popover-runner';",
			options,
			filename: '/repo/libs/brain/popover-next/src/index.ts',
			errors: [{ messageId: 'importedElsewhere' }, { messageId: 'importedElsewhere' }],
		},
		{
			code: "export type BrnOrientation = 'horizontal' | 'vertical';",
			options,
			filename: '/repo/libs/brain/resizable-next/src/lib/model/brn-resizable-model.ts',
			errors: [
				{ messageId: 'declaredElsewhere', data: { name: 'BrnOrientation', importFrom: '@spartan-ng/brain/core' } },
			],
		},
		{
			code: "interface BrnTextDirection { readonly value: 'ltr' | 'rtl' }",
			options,
			filename: tabs,
			errors: [{ messageId: 'declaredElsewhere' }],
		},
		{
			code: 'export class BrnTimeExecutor<Command> {}',
			options,
			filename: '/repo/libs/brain/popover-next/src/lib/brn-popover-time-executor.ts',
			errors: [{ messageId: 'declaredElsewhere' }],
		},
		{
			code: "export function brnTimeStart(): 'wait' { return 'wait'; }",
			options,
			filename: tabs,
			errors: [{ messageId: 'declaredElsewhere' }],
		},
		{
			code: "import { BrnOrientation } from '../core/src/helpers/orientation';",
			options,
			filename: '/repo/libs/helm/tabs-next/src/lib/hlm-tabs.ts',
			errors: [{ messageId: 'importedElsewhere' }],
		},
		{
			code: "import { BrnOrientation } from '../../../core/src/helpers/orientation';",
			options,
			filename: tabs,
			errors: [{ messageId: 'reachesIntoCore' }],
		},
		{
			code: "import { brnMs } from '../../../core/src/helpers/brn-units';",
			options,
			filename: tabs,
			errors: [{ messageId: 'reachesIntoCore' }],
		},
		{
			code: "export * from '../../core/src/time/brn-time';",
			options,
			filename: '/repo/libs/brain/popover-next/src/index.ts',
			errors: [{ messageId: 'reachesIntoCore' }],
		},
		{
			code: "export * from './lib/brn-popover-time-executor';",
			options,
			filename: '/repo/libs/brain/popover-next/src/index.ts',
			errors: [{ messageId: 'formerHome' }],
		},
		{
			code: "import { BrnTimeExecutor } from './brn-popover-time-executor';",
			options,
			filename: '/repo/libs/brain/popover-next/src/lib/brn-popover-runner.ts',
			errors: [{ messageId: 'formerHome' }],
		},
		{
			code: "const brnTimeStart = (): 'wait' => 'wait';",
			options,
			filename: tabs,
			errors: [
				{ messageId: 'declaredElsewhere', data: { name: 'brnTimeStart', importFrom: '@spartan-ng/brain/core' } },
			],
		},
		{
			code: 'export const BrnOrientation = 1;',
			options,
			filename: tabs,
			errors: [{ messageId: 'declaredElsewhere' }],
		},
		{
			code: "type Timer = import('@spartan-ng/brain/popover-next').BrnTimeExecutor<number>;",
			options,
			filename: tabs,
			errors: [{ messageId: 'importedElsewhere' }],
		},
		{
			code: "type Ended = import('../../../core/src/time/brn-time-executor').BrnTimeEnded<never>;",
			options,
			filename: tabs,
			errors: [{ messageId: 'reachesIntoCore' }],
		},
	],
});
