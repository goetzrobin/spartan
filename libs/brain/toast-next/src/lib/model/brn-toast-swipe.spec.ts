import { describe, expect, it } from 'vitest';
import { brnToastSwipeDirection, brnToastSwipeMovement, brnToastSwipeTransform } from './brn-toast-swipe-derived';
import { describeSwipe, move, press, release, run } from './brn-toast-swipe-fixture.test';

describe('BrnToast swipe', () => {
	it('dismisses when the swipe in an allowed direction passes the threshold', () => {
		const step = run([press(), move(0, 1, 0, 1), move(0, 60, 0, 59), release()]);
		expect(describeSwipe(step.state)).toBe('dismissed:down:0,59');
		expect(step.commands).toEqual([{ type: 'dismiss' }]);
	});

	it('does not dismiss below the threshold, and returns to idle', () => {
		const step = run([press(), move(0, 1, 0, 1), move(0, 30, 0, 29), release()]);
		expect(describeSwipe(step.state)).toBe('idle');
		expect(step.commands).toEqual([]);
	});

	it('does not dismiss in a direction that is not allowed, and damps the drag that way', () => {
		const step = run([press(), move(0, -1, 0, -1), move(0, -101, 0, -100)]);
		expect(describeSwipe(step.state)).toBe('tracking#1:swiping:0,-10:-');
		expect(run([press(), move(0, -1, 0, -1), move(0, -101, 0, -100), release()]).commands).toEqual([]);
	});

	it('locks a two-axis swipe to the axis of its first real move', () => {
		const step = run([press(), move(0, 0), move(5, 1, 5, 1), move(5, 80, 0, 79)]);
		expect(describeSwipe(step.state)).toBe('tracking#1:swiping:5,0:right');
		expect(run([press(), move(0, 0), move(5, 1, 5, 1), move(5, 80, 0, 79), release()]).commands).toEqual([]);
	});

	it('cancels a swipe when the pointer turns back by the reverse threshold', () => {
		const events = [press(), move(0, 1, 0, 1), move(0, 50, 0, 49), move(0, 38, 0, -12)];
		expect(describeSwipe(run(events, ['down']).state)).toBe('tracking#1:swiping:0,37:down:cancelled');
		expect(run([...events, move(0, 45, 0, 7), release()], ['down']).commands).toEqual([]);
	});

	it('ignores another pointer, and a cancel of the tracked pointer resets to idle', () => {
		expect(describeSwipe(run([press(), move(0, 50, 0, 50, 2)]).state)).toBe('tracking#1:pressed:0,0:-');
		expect(describeSwipe(run([press(), { type: 'pointer-cancelled', pointerId: 1 }]).state)).toBe('idle');
	});

	it('keeps the movement and direction of a dismissal until a new press starts tracking', () => {
		const dismissed = run([press(), move(0, 1, 0, 1), move(61, 1, 61, 0), release()]);
		expect([brnToastSwipeDirection(dismissed.state), brnToastSwipeMovement(dismissed.state)]).toEqual([
			'right',
			{ x: 61, y: 0 },
		]);
		expect(brnToastSwipeTransform(dismissed.state)).toBe(null);
		const pressedAgain = run([press(), move(0, 1, 0, 1), move(61, 1, 61, 0), release(), press(0, 0, 4)]);
		expect(describeSwipe(pressedAgain.state)).toBe('tracking#4:pressed:0,0:-');
	});

	it('translates the toast by the drag while it tracks', () => {
		const step = run([press(), move(0, 1, 0, 1), move(0, 21, 0, 20)]);
		expect(brnToastSwipeTransform(step.state)).toBe('translateX(0px) translateY(20px) scale(1)');
	});
});
