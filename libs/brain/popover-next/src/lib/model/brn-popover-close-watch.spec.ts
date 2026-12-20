import {
	BRN_CLOSE_WATCH_IDLE,
	type BrnCloseWatchEvent,
	type BrnCloseWatchState,
	brnCloseWatchArmed,
	nextBrnCloseWatch,
} from './brn-popover-close-watch';

type Row = BrnCloseWatchState<string>['kind'];
type Column = BrnCloseWatchEvent<string>['type'] | 'entered/unwanted' | 'request-answered/let-go';

const starts: { readonly [Key in Row]: BrnCloseWatchState<string> } = {
	idle: BRN_CLOSE_WATCH_IDLE,
	arming: { kind: 'arming' },
	armed: { kind: 'armed', watcher: 'w1' },
	spent: { kind: 'spent' },
};

const sent: { readonly [Key in Column]: BrnCloseWatchEvent<string> } = {
	entered: { type: 'entered', wanted: true },
	'entered/unwanted': { type: 'entered', wanted: false },
	'watcher-closed': { type: 'watcher-closed' },
	armed: { type: 'armed', watcher: 'w2' },
	unavailable: { type: 'unavailable' },
	'request-answered': { type: 'request-answered', kept: true },
	'request-answered/let-go': { type: 'request-answered', kept: false },
	left: { type: 'left' },
};

const table: { readonly [R in Row]: { readonly [C in Column]: readonly string[] } } = {
	idle: {
		'entered/unwanted': ['idle'],
		'watcher-closed': ['idle'],
		entered: ['arming', 'create-watcher'],
		armed: ['idle', 'destroy-watcher w2'],
		unavailable: ['idle'],
		'request-answered': ['idle'],
		'request-answered/let-go': ['idle'],
		left: ['idle'],
	},
	arming: {
		'entered/unwanted': ['arming'],
		'watcher-closed': ['arming'],
		entered: ['arming'],
		armed: ['armed'],
		unavailable: ['idle'],
		'request-answered': ['arming'],
		'request-answered/let-go': ['arming'],
		left: ['idle'],
	},
	armed: {
		'entered/unwanted': ['armed'],
		'watcher-closed': ['spent', 'request-close'],
		entered: ['armed'],
		armed: ['armed', 'destroy-watcher w2'],
		unavailable: ['armed'],
		'request-answered': ['armed'],
		'request-answered/let-go': ['spent'],
		left: ['idle', 'destroy-watcher w1'],
	},
	spent: {
		'entered/unwanted': ['spent'],
		'watcher-closed': ['spent'],
		entered: ['spent'],
		armed: ['spent', 'destroy-watcher w2'],
		unavailable: ['spent'],
		'request-answered': ['spent'],
		'request-answered/let-go': ['spent'],
		left: ['idle'],
	},
};

describe('close watch transition table', () => {
	describe.each(Object.keys(starts) as Row[])('from %s', (row) => {
		it.each(Object.keys(sent) as Column[])('%s gives the listed state and commands', (column) => {
			const step = nextBrnCloseWatch(starts[row], sent[column]);
			const commands = step.commands.map((command) =>
				command.type === 'destroy-watcher' ? `destroy-watcher ${command.watcher}` : command.type,
			);
			expect([step.state.kind, ...commands]).toEqual(table[row][column]);
		});
	});

	it('counts only an armed watch as one that takes close requests', () => {
		expect((Object.keys(starts) as Row[]).filter((row) => brnCloseWatchArmed(starts[row]))).toEqual(['armed']);
	});
});
