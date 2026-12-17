export function brnIsFiniteAnimation(animation: Animation): boolean {
	const timing = animation.effect?.getTiming();
	return timing?.duration !== Infinity && timing?.iterations !== Infinity;
}

export function brnFiniteAnimations(element: Element): Animation[] {
	return element.getAnimations().filter(brnIsFiniteAnimation);
}
