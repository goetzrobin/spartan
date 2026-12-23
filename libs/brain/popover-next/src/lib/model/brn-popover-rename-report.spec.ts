import { type BrnTriggerId, toBrnTriggerId } from './brn-popover-model';
import { type BrnEndOfUpdate, brnRenameReport } from './brn-popover-rename-report';

const a = toBrnTriggerId('a');
const b = toBrnTriggerId('b');
const c = toBrnTriggerId('c');
const d = toBrnTriggerId('d');
const holding = (...entries: readonly (readonly [BrnTriggerId, string])[]) => new Map(entries);

/** The popup is at `d`. The owner renamed `one` from `a` to it in this update. */
const byOwner = { known: holding([d, 'one'], [b, 'two']), atStart: holding([a, 'one'], [b, 'two']) };
/** The popup is at `a`, and the owner renamed nothing. */
const alone = { known: holding([a, 'one'], [b, 'two']), atStart: holding([a, 'one'], [b, 'two']) };

describe('what the popover hears at the end of an update', () => {
	const cases: readonly (readonly [string, BrnEndOfUpdate<string>, ReturnType<typeof brnRenameReport>])[] = [
		[
			'nothing, if its trigger did not rename itself',
			{
				update: { ...alone, renames: new Map([['two', d]]), removals: 0 },
				holders: holding([a, 'one'], [d, 'two']),
				popup: { id: a, owned: true },
			},
			null,
		],
		[
			'nothing, if its trigger has the same id',
			{
				update: { ...alone, renames: new Map([['one', a]]), removals: 1 },
				holders: holding([a, 'one'], [b, 'two']),
				popup: { id: a, owned: true },
			},
			null,
		],
		[
			'a rename, if that is the only change',
			{
				update: { ...alone, renames: new Map([['one', d]]), removals: 0 },
				holders: holding([d, 'one'], [b, 'two']),
				popup: { id: a, owned: true },
			},
			{ type: 'trigger-renamed', from: a, to: d },
		],
		[
			'that its row is gone, if several changed and nobody has the id',
			{
				update: { ...alone, renames: new Map([['one', d]]), removals: 1 },
				holders: holding([d, 'one'], [b, 'two']),
				popup: { id: a, owned: true },
			},
			{ type: 'trigger-recycled', trigger: a, kept: false },
		],
		[
			'that its row is elsewhere, if another one has the id',
			{
				update: {
					...alone,
					renames: new Map([
						['one', d],
						['two', a],
					]),
					removals: 0,
				},
				holders: holding([d, 'one'], [a, 'two']),
				popup: { id: a, owned: true },
			},
			{ type: 'trigger-recycled', trigger: a, kept: true },
		],
		[
			'a rename after the owner renamed it too, if that is the only change, although a new trigger has the id the owner gave',
			{
				update: { ...byOwner, renames: new Map([['one', c]]), removals: 0 },
				holders: holding([c, 'one'], [d, 'three'], [b, 'two']),
				popup: { id: d, owned: true },
			},
			{ type: 'trigger-renamed', from: d, to: c },
		],
		[
			'a rename, if its trigger has the id again that it had before the owner renamed it, although others changed',
			{
				update: {
					...byOwner,
					renames: new Map([
						['one', a],
						['two', d],
					]),
					removals: 0,
				},
				holders: holding([a, 'one'], [d, 'two']),
				popup: { id: d, owned: true },
			},
			{ type: 'trigger-renamed', from: d, to: a },
		],
		[
			'the same in a popup that is closing',
			{
				update: { ...byOwner, renames: new Map([['one', a]]), removals: 0 },
				holders: holding([a, 'one'], [b, 'two']),
				popup: { id: d, owned: false },
			},
			{ type: 'trigger-renamed', from: d, to: a },
		],
		[
			'nothing else in a popup that is closing',
			{
				update: { ...alone, renames: new Map([['one', d]]), removals: 0 },
				holders: holding([d, 'one'], [b, 'two']),
				popup: { id: a, owned: false },
			},
			null,
		],
	];

	it.each(cases)('%s', (_name, end, event) => {
		expect(brnRenameReport(end)).toEqual(event);
	});
});
