import { brnFiniteAnimations, brnIsFiniteAnimation } from './brn-finite-animations';

const KEYFRAMES = [{ opacity: 0 }, { opacity: 1 }];

function animatedElement(): HTMLElement {
	const element = document.createElement('div');
	document.body.append(element);
	return element;
}

describe('brnIsFiniteAnimation', () => {
	it('keeps an animation with a finite duration and a finite count of iterations', () => {
		const element = animatedElement();
		const fade = element.animate(KEYFRAMES, { duration: 200, iterations: 3 });
		expect(brnIsFiniteAnimation(fade)).toBe(true);
		element.remove();
	});

	it('drops an animation that repeats without end, or whose one iteration never ends', () => {
		const element = animatedElement();
		const spin = element.animate(KEYFRAMES, { duration: 200, iterations: Infinity });
		const hold = element.animate(KEYFRAMES, { duration: Infinity });
		expect([brnIsFiniteAnimation(spin), brnIsFiniteAnimation(hold)]).toEqual([false, false]);
		element.remove();
	});

	it('keeps an animation without an effect, as Base UI does', () => {
		expect(brnIsFiniteAnimation(new Animation(null))).toBe(true);
	});
});

describe('brnFiniteAnimations', () => {
	it('returns the finite animations of the element, including a CSS animation, and not an infinite one', () => {
		const style = document.createElement('style');
		style.textContent =
			'@keyframes brn-finite-test-spin { to { rotate: 360deg; } } .brn-finite-test-spin { animation: brn-finite-test-spin 1s linear infinite !important; }';
		document.head.append(style);
		const element = animatedElement();
		element.classList.add('brn-finite-test-spin');
		const fade = element.animate(KEYFRAMES, 200);
		expect(element.getAnimations()).toHaveLength(2);
		expect(brnFiniteAnimations(element)).toEqual([fade]);
		element.remove();
		style.remove();
	});

	it('includes the animations of descendants only when asked for the subtree', () => {
		const element = animatedElement();
		const child = document.createElement('span');
		element.append(child);
		const fade = child.animate(KEYFRAMES, 200);
		expect([brnFiniteAnimations(element), brnFiniteAnimations(element, { subtree: true })]).toEqual([[], [fade]]);
		element.remove();
	});
});
