import type { BrnTriggerId } from './brn-popover-model';
import type { BrnTriggerRenamedBy } from './brn-popover-trigger-cell';

export interface BrnTriggerRename {
	readonly from: BrnTriggerId;
	readonly to: BrnTriggerId;
	readonly by: BrnTriggerRenamedBy;
}

/** What one pass of renames and removals did to the active trigger. */
export type BrnTriggerRenameOutcome =
	| { readonly kind: 'same' }
	| { readonly kind: 'renamed'; readonly to: BrnTriggerId }
	| { readonly kind: 'moved' }
	| { readonly kind: 'gone' };

export interface BrnTriggerRenamePass {
	readonly active: BrnTriggerId;
	readonly rename: BrnTriggerRename;
	/** Whether the renamed element itself is registered under its new id, and not one that replaced it. */
	readonly holdsNewId: boolean;
	/** Elements that changed their own id or were removed. */
	readonly ownChanges: number;
	readonly registered: (id: BrnTriggerId) => boolean;
}

/**
 * The id under which the popover knows a removed trigger. It hears of an owner's renames at the end of
 * the pass, so until then it knows the trigger by the id it had before.
 */
export function brnRemovedTriggerId(id: BrnTriggerId, rename: BrnTriggerRename | undefined): BrnTriggerId {
	if (rename === undefined) return id;
	switch (rename.by) {
		case 'owner': {
			return rename.from;
		}
		case 'trigger': {
			return id;
		}
	}
}

/**
 * One element changing its id is a rename, and so is every id the owner changes. Many elements
 * changing their own ids at once is a list reusing elements: the popup then stays with its row's
 * id, wherever that id is now.
 */
export function brnTriggerRenameOutcome(pass: BrnTriggerRenamePass): BrnTriggerRenameOutcome {
	const { active, rename } = pass;
	if (rename.to === active) return { kind: 'same' };
	switch (rename.by) {
		case 'owner': {
			return pass.holdsNewId ? { kind: 'renamed', to: rename.to } : { kind: 'gone' };
		}
		case 'trigger': {
			if (pass.registered(active)) return { kind: 'moved' };
			return pass.ownChanges === 1 ? { kind: 'renamed', to: rename.to } : { kind: 'gone' };
		}
	}
}
