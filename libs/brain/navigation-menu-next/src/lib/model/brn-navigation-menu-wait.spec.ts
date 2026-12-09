import {
	type BrnNavigationMenuWaitEnd,
	type BrnNavigationMenuWaitNext,
	brnNavigationMenuWaitEnded,
} from './brn-navigation-menu-wait';

type Panel = 'a' | 'b';
type Ended = BrnNavigationMenuWaitEnd<Panel>;
type Next = BrnNavigationMenuWaitNext<Panel>;

const table: readonly [string, Ended, Next][] = [
	[
		'a painted first frame reports first-frame-painted for its change',
		{ command: 'after-frame', token: { type: 'first-frame-painted', change: 3 }, outcome: 'completed' },
		{ type: 'first-frame-painted', change: 3 },
	],
	[
		'a painted leave frame waits for the leave animations of its panel',
		{ command: 'after-frame', token: { type: 'leave-painted', panel: 'a', change: 3 }, outcome: 'completed' },
		{ type: 'await-leave-animations', panel: 'a', change: 3 },
	],
	[
		'an ended mount delay reports mount-settled for its step',
		{ command: 'after-delay', token: { type: 'mount-settled', step: 2 }, outcome: 'completed' },
		{ type: 'mount-settled', step: 2 },
	],
	[
		'an ended resize delay reports resize-settled for its step',
		{ command: 'after-delay', token: { type: 'resize-settled', step: 2 }, outcome: 'completed' },
		{ type: 'resize-settled', step: 2 },
	],
	[
		'completed leave animations report leave-finished for their change',
		{ command: 'after-animations', token: { type: 'leave-animations', change: 3 }, outcome: 'completed' },
		{ type: 'leave-finished', change: 3 },
	],
	[
		'interrupted leave animations report leave-interrupted for their change',
		{ command: 'after-animations', token: { type: 'leave-animations', change: 3 }, outcome: 'interrupted' },
		{ type: 'leave-interrupted', change: 3 },
	],
	[
		'settles at once when no frame can be awaited: a refused first frame reports first-frame-painted',
		{ command: 'after-frame', token: { type: 'first-frame-painted', change: 3 }, outcome: 'refused' },
		{ type: 'first-frame-painted', change: 3 },
	],
	[
		'a refused leave frame goes on to the leave animations of its panel',
		{ command: 'after-frame', token: { type: 'leave-painted', panel: 'a', change: 3 }, outcome: 'refused' },
		{ type: 'await-leave-animations', panel: 'a', change: 3 },
	],
	[
		'a refused mount delay reports mount-settled for its step',
		{ command: 'after-delay', token: { type: 'mount-settled', step: 2 }, outcome: 'refused' },
		{ type: 'mount-settled', step: 2 },
	],
	[
		'a refused resize delay reports resize-settled for its step',
		{ command: 'after-delay', token: { type: 'resize-settled', step: 2 }, outcome: 'refused' },
		{ type: 'resize-settled', step: 2 },
	],
	[
		'refused leave animations report leave-finished, as if none ran',
		{ command: 'after-animations', token: { type: 'leave-animations', change: 3 }, outcome: 'refused' },
		{ type: 'leave-finished', change: 3 },
	],
];

describe('brnNavigationMenuWaitEnded', () => {
	it.each(table)('%s', (_name, ended, next) => {
		expect(brnNavigationMenuWaitEnded(ended)).toEqual(next);
	});

	it('has a row for every wait command, token and outcome', () => {
		expect(table.map(([, ended]) => `${ended.command} ${ended.token.type} ${ended.outcome}`).sort()).toEqual(
			[
				'after-frame first-frame-painted completed',
				'after-frame leave-painted completed',
				'after-delay mount-settled completed',
				'after-delay resize-settled completed',
				'after-animations leave-animations completed',
				'after-animations leave-animations interrupted',
				'after-frame first-frame-painted refused',
				'after-frame leave-painted refused',
				'after-delay mount-settled refused',
				'after-delay resize-settled refused',
				'after-animations leave-animations refused',
			].sort(),
		);
	});
});
