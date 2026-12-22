import type { Page } from '@playwright/test';

export type Elapsed = () => Promise<number>;

// The time between two Playwright steps depends on the machine, so the page takes both times itself.
// Call these before the pointer moves; the result waits for the change and gives the milliseconds.

// From the pointer entering the trigger to its popup being added.
export function measureOpening(page: Page, trigger: string, popup: string): Promise<Elapsed> {
	return measure(page, { trigger, popup, from: 'pointerenter', open: true });
}

// From the pointer leaving the trigger to its popup starting to close, without its exit animation.
export function measureClosing(page: Page, trigger: string, popup: string): Promise<Elapsed> {
	return measure(page, { trigger, popup, from: 'pointerleave', open: false });
}

interface Measurement {
	readonly trigger: string;
	readonly popup: string;
	readonly from: 'pointerenter' | 'pointerleave';
	readonly open: boolean;
}

async function measure(page: Page, measurement: Measurement): Promise<Elapsed> {
	const handle = await page.evaluateHandle(({ trigger, popup, from, open }) => {
		const element = document.querySelector(trigger);
		if (element === null) throw new Error(`nothing matches ${trigger}`);
		const reached = () => (document.querySelector(`${popup}:not([data-closed])`) !== null) === open;
		const elapsed = new Promise<number>((resolve, reject) => {
			element.addEventListener(
				from,
				() => {
					const startedAt = performance.now();
					if (reached()) {
						reject(new Error(`${popup} was already ${open ? 'open' : 'closed'} at the ${from} of ${trigger}`));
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
