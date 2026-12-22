import type { BrnAddedPopoverBehavior, BrnNamedPopoverBehavior, BrnPopoverBehavior } from './brn-popover-behavior-api';

export type BrnPopoverBehaviorSource = Partial<BrnPopoverBehavior>;

export function brnBehaviorNamed(
	current: BrnPopoverBehaviorSource,
	source: BrnNamedPopoverBehavior,
): BrnPopoverBehaviorSource {
	if (current.outsidePress !== undefined) {
		throw new Error(
			'BrnPopover: `behavior.use()` was called twice for one overlay. ' +
				'The second call would silently replace the outside press policy of the first. ' +
				'Fix: call `behavior.add()` in the directive that only adds to the overlay.',
		);
	}
	return { ...merged(current, source), outsidePress: source.outsidePress };
}

export function brnBehaviorAdded(
	current: BrnPopoverBehaviorSource,
	{ outsidePress: _, ...source }: BrnAddedPopoverBehavior,
): BrnPopoverBehaviorSource {
	return merged(current, source);
}

function merged(current: BrnPopoverBehaviorSource, source: BrnPopoverBehaviorSource): BrnPopoverBehaviorSource {
	const earlier = current.announced;
	const later = source.announced;
	if (earlier === undefined || later === undefined) return { ...current, ...source };
	return {
		...current,
		...source,
		announced: (announcement) => {
			earlier(announcement);
			later(announcement);
		},
	};
}
