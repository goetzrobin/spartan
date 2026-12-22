import type { Page } from '@playwright/test';

export type Elapsed = () => Promise<number>;

// How long the page waits for the pointer and for the change before it gives up with a message.
const DEADLINE_MS = 10_000;

// The time between two Playwright steps depends on the machine, so the page takes both times itself.
// Call these before the pointer moves; the result waits for the change and gives the milliseconds.

// From the pointer entering the trigger to its popup being added, visible or not: for a lower bound.
export function measureAdding(page: Page, trigger: string, popup: string): Promise<Elapsed> {
	return measure(page, { trigger, from: 'pointerenter', popup, until: 'added' });
}

// From the pointer entering the trigger to its popup being visible: for an upper bound.
export function measureOpening(page: Page, trigger: string, popup: string): Promise<Elapsed> {
	return measure(page, { trigger, from: 'pointerenter', popup, until: 'visible' });
}

// From the pointer leaving the trigger to its popup starting to close, without its exit animation.
export function measureClosing(page: Page, trigger: string, popup: string): Promise<Elapsed> {
	return measure(page, { trigger, from: 'pointerleave', popup, until: 'closing' });
}

// From the pointer leaving the trigger to its popup being removed, with its exit animation.
export function measureRemoval(page: Page, trigger: string, popup: string): Promise<Elapsed> {
	return measure(page, { trigger, from: 'pointerleave', popup, until: 'removed' });
}

interface Measurement {
	readonly trigger: string;
	readonly from: 'pointerenter' | 'pointerleave';
	readonly popup: string;
	readonly until: 'added' | 'visible' | 'closing' | 'removed';
}

async function measure(page: Page, measurement: Measurement): Promise<Elapsed> {
	const handle = await page.evaluateHandle(
		({ trigger, from, popup, until, deadline }) => {
			const element = document.querySelector(trigger);
			if (element === null) throw new Error(`nothing matches ${trigger}`);
			const reached = (): boolean => {
				const found = document.querySelector(popup);
				switch (until) {
					case 'added':
						return found !== null;
					case 'visible':
						return found !== null && found.checkVisibility({ visibilityProperty: true });
					case 'closing':
						return found === null || found.hasAttribute('data-closed');
					case 'removed':
						return found === null;
				}
			};
			const elapsed = new Promise<number>((resolve, reject) => {
				const seen = { from: false };
				const late = setTimeout(() => {
					const missing = seen.from ? `${popup} was not ${until}` : `${trigger} had no ${from}`;
					reject(new Error(`${missing} after ${deadline} ms (waiting for ${popup} after the ${from} of ${trigger})`));
				}, deadline);
				element.addEventListener(
					from,
					() => {
						const startedAt = performance.now();
						seen.from = true;
						if (reached()) {
							clearTimeout(late);
							reject(new Error(`${popup} was already ${until} at the ${from} of ${trigger}`));
							return;
						}
						const observer = new MutationObserver(() => {
							if (!reached()) return;
							observer.disconnect();
							clearTimeout(late);
							resolve(performance.now() - startedAt);
						});
						observer.observe(document, { childList: true, subtree: true, attributes: true });
					},
					{ capture: true, once: true },
				);
			});
			return { elapsed };
		},
		{ ...measurement, deadline: DEADLINE_MS },
	);
	return () => handle.evaluate(({ elapsed }) => elapsed);
}
