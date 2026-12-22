import type { Page } from '@playwright/test';

export type Elapsed = () => Promise<number>;

// The time between two Playwright steps depends on the machine, so the page takes both times itself.
// Call these before the pointer moves; the result waits for the change and gives the milliseconds.

// From the pointer entering the trigger to its popup being added.
export function measureOpening(page: Page, trigger: string, popup: string): Promise<Elapsed> {
	return measure(page, { trigger, from: 'pointerenter', until: popup, present: true });
}

// From the pointer leaving the trigger to its popup starting to close, without its exit animation.
export function measureClosing(page: Page, trigger: string, popup: string): Promise<Elapsed> {
	return measure(page, { trigger, from: 'pointerleave', until: `${popup}:not([data-closed])`, present: false });
}

// From the pointer leaving the trigger to its popup being removed, with its exit animation.
export function measureRemoval(page: Page, trigger: string, popup: string): Promise<Elapsed> {
	return measure(page, { trigger, from: 'pointerleave', until: popup, present: false });
}

interface Measurement {
	readonly trigger: string;
	readonly from: 'pointerenter' | 'pointerleave';
	readonly until: string;
	readonly present: boolean;
}

async function measure(page: Page, measurement: Measurement): Promise<Elapsed> {
	const handle = await page.evaluateHandle(({ trigger, from, until, present }) => {
		const element = document.querySelector(trigger);
		if (element === null) throw new Error(`nothing matches ${trigger}`);
		const reached = () => (document.querySelector(until) !== null) === present;
		const elapsed = new Promise<number>((resolve, reject) => {
			element.addEventListener(
				from,
				() => {
					const startedAt = performance.now();
					if (reached()) {
						reject(new Error(`${until} was already ${present ? 'there' : 'gone'} at the ${from} of ${trigger}`));
						return;
					}
					const observer = new MutationObserver(() => {
						if (!reached()) return;
						observer.disconnect();
						resolve(performance.now() - startedAt);
					});
					observer.observe(document, { childList: true, subtree: true, attributes: true });
				},
				{ capture: true, once: true },
			);
		});
		return { elapsed };
	}, measurement);
	return () => handle.evaluate(({ elapsed }) => elapsed);
}
