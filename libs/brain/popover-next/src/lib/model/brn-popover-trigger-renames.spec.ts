import { toBrnTriggerId } from './brn-popover-model';
import type { BrnTriggerRenamedBy } from './brn-popover-trigger-cell';
import {
	type BrnTriggerRenameOutcome,
	brnRemovedTriggerId,
	brnTriggerRenameOutcome,
} from './brn-popover-trigger-renames';

const active = toBrnTriggerId('active');
const next = toBrnTriggerId('next');
const renamed: BrnTriggerRenameOutcome = { kind: 'renamed', to: next };

interface Row {
	readonly by: BrnTriggerRenamedBy;
	readonly holdsNewId: boolean;
	readonly registered: readonly string[];
	readonly ownChanges: number;
	readonly outcome: BrnTriggerRenameOutcome;
}

const rows: readonly Row[] = [
	{ by: 'owner', holdsNewId: true, registered: ['next'], ownChanges: 0, outcome: renamed },
	{ by: 'owner', holdsNewId: true, registered: ['next'], ownChanges: 2, outcome: renamed },
	{ by: 'owner', holdsNewId: true, registered: ['next', 'active'], ownChanges: 0, outcome: renamed },
	{ by: 'owner', holdsNewId: false, registered: ['next'], ownChanges: 0, outcome: { kind: 'gone' } },
	{ by: 'owner', holdsNewId: false, registered: [], ownChanges: 1, outcome: { kind: 'gone' } },
	{ by: 'trigger', holdsNewId: true, registered: ['next'], ownChanges: 1, outcome: renamed },
	{ by: 'trigger', holdsNewId: true, registered: ['next'], ownChanges: 2, outcome: { kind: 'gone' } },
	{ by: 'trigger', holdsNewId: true, registered: ['next', 'active'], ownChanges: 2, outcome: { kind: 'moved' } },
	{ by: 'trigger', holdsNewId: false, registered: [], ownChanges: 2, outcome: { kind: 'gone' } },
];

describe('brnTriggerRenameOutcome', () => {
	it.each(rows)(
		'renamed by the $by, holds the new id: $holdsNewId, registered $registered, $ownChanges own changes: $outcome.kind',
		({ by, holdsNewId, registered, ownChanges, outcome }) => {
			expect(
				brnTriggerRenameOutcome({
					active,
					rename: { from: active, to: next, by },
					holdsNewId,
					ownChanges,
					registered: (id) => registered.includes(id),
				}),
			).toEqual(outcome);
		},
	);

	it.each(['owner', 'trigger'] as const)('renamed by the %s back to its own id: same', (by) => {
		expect(
			brnTriggerRenameOutcome({
				active,
				rename: { from: next, to: active, by },
				holdsNewId: true,
				ownChanges: 1,
				registered: () => true,
			}),
		).toEqual({ kind: 'same' });
	});
});

describe('brnRemovedTriggerId', () => {
	it('names a trigger by the id the popover knows', () => {
		expect(brnRemovedTriggerId(next, undefined)).toBe(next);
		expect(brnRemovedTriggerId(next, { from: active, to: next, by: 'owner' })).toBe(active);
		expect(brnRemovedTriggerId(next, { from: active, to: next, by: 'trigger' })).toBe(next);
	});
});
