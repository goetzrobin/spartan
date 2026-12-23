import { brnCloseType, brnFocusRing } from './brn-popover-close-type';
import {
	type BrnFinalFocusMoment,
	type BrnFocusRing,
	type BrnFocusWhen,
	brnTargetFocus,
} from './brn-popover-focus-model';
import type {
	BrnCloseBy,
	BrnCloseRequest,
	BrnPopoverChangeReason,
	BrnPopoverCommand,
	BrnPopoverContext,
	BrnPopoverOwner,
} from './brn-popover-model';
import { ownerSource, ownerTrigger } from './brn-popover-owner';

function finalFocus(
	moment: BrnFinalFocusMoment,
	owner: BrnPopoverOwner,
	reason: BrnPopoverChangeReason,
	by: BrnCloseBy,
	context: BrnPopoverContext,
): BrnPopoverCommand[] {
	const afterPress = moment === 'final-after-press';
	const rule = context.finalFocus;
	switch (rule.kind) {
		case 'none': {
			return [];
		}
		case 'custom': {
			const closeType = brnCloseType(reason, by);
			const ring = brnFocusRing(closeType);
			return [
				{
					type: afterPress ? 'focus-final-after-press' : 'focus-final',
					reason,
					closeType,
					trigger: ownerTrigger(owner),
					ring,
				},
			];
		}
		case 'trigger': {
			return rule.blockedBy.includes(reason)
				? []
				: [returnFocus(owner, afterPress ? 'next-frame-if-lost' : rule.when, brnFocusRing(brnCloseType(reason, by)))];
		}
	}
}

function returnFocus(owner: BrnPopoverOwner, when: BrnFocusWhen, ring: BrnFocusRing): BrnPopoverCommand {
	switch (owner.kind) {
		case 'trigger': {
			return { type: 'focus', target: 'trigger', when, trigger: owner.trigger, source: ownerSource(owner), ring };
		}
		case 'program': {
			const trigger = owner.trigger ?? owner.fallback;
			return { type: 'focus', target: 'before-open', when, trigger, source: null, ring };
		}
		case 'area': {
			return { type: 'focus', target: 'before-open', when, trigger: null, source: ownerSource(owner), ring };
		}
	}
}

export function brnFocusReadsTree(focus: BrnCloseRequest['focus']): boolean {
	return focus !== null && typeof focus === 'object' && 'when' in focus && focus.when === 'lost-in-family';
}

export function brnCloseFocusCommands(
	owner: BrnPopoverOwner,
	close: BrnCloseRequest,
	context: BrnPopoverContext,
): BrnPopoverCommand[] {
	const { focus, reason, by } = close;
	if (focus === null) {
		return [];
	}
	if (focus === 'final' || focus === 'final-after-press') {
		return finalFocus(focus, owner, reason, by, context);
	}
	const move = { when: 'always' as const, trigger: ownerTrigger(owner), source: ownerSource(owner) };
	if (typeof focus === 'object') {
		return [focus.target === 'pressed-control' ? { type: 'focus', ...focus } : { type: 'focus', ...move, ...focus }];
	}
	return [{ type: 'focus', ...brnTargetFocus(focus, move, 'browser') }];
}
