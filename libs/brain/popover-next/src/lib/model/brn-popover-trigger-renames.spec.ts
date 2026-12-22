import { toBrnTriggerId } from './brn-popover-model';
import type { BrnTriggerRenamedBy } from './brn-popover-trigger-cell';
import { type BrnTriggerRenameOutcome, brnTriggerRenameOutcome } from './brn-popover-trigger-renames';

const active = toBrnTriggerId('active');
const next = toBrnTriggerId('next');
const renamed: BrnTriggerRenameOutcome = { kind: 'renamed', to: next };

interface Row {
	readonly by: BrnTriggerRenamedBy;
	readonly registered: readonly string[];
	readonly ownChanges: number;
	readonly outcome: BrnTriggerRenameOutcome;
}

const rows: readonly Row[] = [
	{ by: 'owner', registered: ['next'], ownChanges: 0, outcome: renamed },
	{ by: 'owner', registered: ['next'], ownChanges: 2, outcome: renamed },
	{ by: 'owner', registered: ['next', 'active'], ownChanges: 0, outcome: renamed },
	{ by: 'owner', registered: ['active'], ownChanges: 1, outcome: { kind: 'gone' } },
	{ by: 'owner', registered: [], ownChanges: 1, outcome: { kind: 'gone' } },
	{ by: 'trigger', registered: ['next'], ownChanges: 1, outcome: renamed },
	{ by: 'trigger', registered: ['next'], ownChanges: 2, outcome: { kind: 'gone' } },
	{ by: 'trigger', registered: ['next', 'active'], ownChanges: 2, outcome: { kind: 'moved' } },
	{ by: 'trigger', registered: [], ownChanges: 2, outcome: { kind: 'gone' } },
];

describe('brnTriggerRenameOutcome', () => {
	it.each(rows)(
		'renamed by the $by, registered $registered, $ownChanges own changes: $outcome.kind',
		({ by, registered, ownChanges, outcome }) => {
			expect(
				brnTriggerRenameOutcome({
					active,
					rename: { to: next, by },
					ownChanges,
					registered: (id) => registered.includes(id),
				}),
			).toEqual(outcome);
		},
	);

	it.each(['owner', 'trigger'] as const)('renamed by the %s back to its own id: same', (by) => {
		expect(
			brnTriggerRenameOutcome({ active, rename: { to: active, by }, ownChanges: 1, registered: () => true }),
		).toEqual({ kind: 'same' });
	});
});
