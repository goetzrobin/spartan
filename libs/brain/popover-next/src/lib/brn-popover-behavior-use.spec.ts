import { BrnPopoverBehaviors } from './brn-popover-behavior';
import { brnDragOutsidePress } from './model/brn-overlay-press-policy';
import type { BrnOutsidePressScene } from './model/brn-popover-outside-press';

const scene: BrnOutsidePressScene = {
	modality: { focus: 'trapped', blocksPage: false, scrollLock: 'none' },
	cover: 'none',
};
const sloppy = { mouse: 'sloppy', touch: 'sloppy' } as const;
const announcement = { type: 'announce-hidden' } as const;

describe('the behavior of a popover, and who sets it', () => {
	it('has the policy of the popover itself when nothing named one', () => {
		const behavior = new BrnPopoverBehaviors();
		behavior.add({ closeOnEscape: () => false });
		expect(behavior.outsidePress(scene)).toEqual({ mouse: 'intentional', touch: 'drag' });
		expect(behavior.outsidePress({ ...scene, cover: 'backdrop' })).toEqual({
			mouse: 'intentional',
			touch: 'intentional',
		});
	});

	it('asks the policy that was named with the modality and the cover of the press', () => {
		const behavior = new BrnPopoverBehaviors();
		const asked: BrnOutsidePressScene[] = [];
		behavior.use({
			outsidePress: (at) => {
				asked.push(at);
				return sloppy;
			},
		});
		expect(behavior.outsidePress(scene)).toEqual(sloppy);
		expect(asked).toEqual([scene]);
	});

	it('throws when a second directive names a policy for the same overlay, and keeps the first', () => {
		const behavior = new BrnPopoverBehaviors();
		behavior.use({ outsidePress: () => sloppy });
		expect(() => behavior.use({ outsidePress: brnDragOutsidePress })).toThrow(
			'BrnPopover: `behavior.use()` was called twice for one overlay. ' +
				'The second call would silently replace the outside press policy of the first. ' +
				'Fix: call `behavior.add()` in the directive that only adds to the overlay.',
		);
		expect(behavior.outsidePress(scene)).toEqual(sloppy);
	});

	it.each(['before', 'after'] as const)('keeps the policy when a directive adds %s it is named', (order) => {
		const behavior = new BrnPopoverBehaviors();
		const heard: string[] = [];
		const add = () => behavior.add({ closeOnEscape: () => false, announced: () => heard.push('added') });
		const name = () => behavior.use({ outsidePress: () => sloppy, announced: () => heard.push('named') });
		for (const call of order === 'before' ? [add, name] : [name, add]) call();
		behavior.announced(announcement);
		expect(behavior.outsidePress(scene)).toEqual(sloppy);
		expect(behavior.closeOnEscape()).toBe(false);
		expect(heard).toEqual(order === 'before' ? ['added', 'named'] : ['named', 'added']);
	});

	it('takes the later value when a popup that mounts again adds the same field', () => {
		const behavior = new BrnPopoverBehaviors();
		behavior.use({ outsidePress: () => sloppy });
		for (const value of [true, false]) behavior.add({ initialFocus: () => value });
		expect(behavior.initialFocus()).toBe(false);
	});
});
