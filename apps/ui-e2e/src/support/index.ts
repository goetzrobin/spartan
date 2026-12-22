import { test as base, expect, selectors, type Locator, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

export { expect };

export const STORY_ROOT = '#test-root';
export const ZONELESS = !!process.env['VERIFY_ZONELESS'];

// Tests that fail on the zoneless build, with the reason. They run as `test.fail`, so the list can only shrink.
const ZONELESS_KNOWN: Record<string, string> = JSON.parse(
	readFileSync(createRequire(import.meta.url).resolve('../../zoneless-known.json'), 'utf8'),
);

// Testing Library's ByText matches an element's own text; Playwright's getByText matches its whole text.
export function byText(scope: Page | Locator, text: string | RegExp): Locator {
	const matcher = typeof text === 'string' ? { text } : { source: text.source, flags: text.flags.replace(/[gy]/g, '') };
	return scope.locator(`own-text=${encodeURIComponent(JSON.stringify(matcher))}`);
}

const ownTextEngine = () => ({
	queryAll(root: Element | Document, body: string): Element[] {
		const matcher = JSON.parse(decodeURIComponent(body)) as { text?: string; source?: string; flags?: string };
		const pattern = matcher.source === undefined ? undefined : new RegExp(matcher.source, matcher.flags);
		const ownText = (element: Element): string => {
			if (element instanceof HTMLInputElement && ['submit', 'button', 'reset'].includes(element.type)) {
				return element.value;
			}
			let text = '';
			for (const node of Array.from(element.childNodes)) {
				if (node.nodeType === Node.TEXT_NODE) text += node.textContent ?? '';
			}
			return text;
		};
		return Array.from(root.querySelectorAll('*')).filter((element) => {
			if (element.matches('script, style')) return false;
			const text = ownText(element).trim().replace(/\s+/g, ' ');
			return pattern ? pattern.test(text) : text === matcher.text;
		});
	},
	query(root: Element | Document, body: string): Element | undefined {
		return this.queryAll(root, body)[0];
	},
});

const ownTextRegistered = selectors.register('own-text', ownTextEngine);

const AXE_SOURCE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');

type AxeViolation = {
	id: string;
	impact?: string | null;
	help: string;
	helpUrl: string;
	nodes: { target: unknown[]; failureSummary?: string }[];
};

type A11yRecord = { context: string; violations: AxeViolation[]; passes: number };

const PLACEHOLDER_IMAGE = Buffer.from(
	'iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAD0lEQVR4nGNYgAMwDC0JAON6eAHQIWnvAAAAAElFTkSuQmCC',
	'base64',
);

/**
 * The explorer's counts of stories and traces, and the bars drawn from them. They change with every
 * pull request that adds a story or a test, so a final screenshot that shows them covers them.
 */
export const EXPLORER_COUNTS: readonly string[] = ['[data-explorer-count]'];

export const test = base.extend<
	{ a11yLog: A11yRecord[]; finalScreenshotMask: readonly string[]; ownNetworkOnly: void; zonelessKnown: void },
	{ ownTextSelector: void }
>({
	// Selectors of the elements the final screenshot paints over. Only for content that changes with
	// unrelated pull requests; set it with `test.use` in the spec that shows such content.
	finalScreenshotMask: [[], { option: true }],

	zonelessKnown: [
		async ({}, use, testInfo) => {
			const reason = ZONELESS ? ZONELESS_KNOWN[testInfo.titlePath.join(' › ')] : undefined;
			testInfo.fail(reason !== undefined, reason);
			await use();
		},
		{ auto: true },
	],

	ownNetworkOnly: [
		async ({ context, baseURL }, use) => {
			const own = new URL(baseURL ?? 'http://localhost').host;
			await context.route(
				(url) => url.protocol.startsWith('http') && url.host !== own,
				(route) =>
					route.request().resourceType() === 'image'
						? route.fulfill({ contentType: 'image/png', body: PLACEHOLDER_IMAGE })
						: route.abort(),
			);
			await use();
		},
		{ auto: true },
	],

	ownTextSelector: [
		async ({}, use) => {
			await ownTextRegistered;
			await use();
		},
		{ scope: 'worker', auto: true },
	],

	a11yLog: [
		async ({ page, finalScreenshotMask }, use, testInfo) => {
			const log: A11yRecord[] = [];
			a11yLogs.set(testInfo.testId, log);
			await use(log);
			a11yLogs.delete(testInfo.testId);
			if (log.length > 0) {
				await testInfo.attach('a11y.json', { body: JSON.stringify(log, null, 2), contentType: 'application/json' });
			}
			try {
				await settle(page);
				const file = testInfo.outputPath('final.png');
				await page.screenshot({
					path: file,
					animations: 'disabled',
					caret: 'hide',
					style: `x-pw-glass { display: none !important; } ${maskStyle(finalScreenshotMask)}`,
				});
				await testInfo.attach('final', { path: file, contentType: 'image/png' });
			} catch {
				// Playwright may have closed the page already when a test failed hard.
			}
		},
		{ auto: true },
	],
});

const a11yLogs = new Map<string, A11yRecord[]>();

// Playwright's own `mask` option draws its boxes inside x-pw-glass, which the final screenshot hides
// together with the action markers of the recording. So the mask is a style of the page: each element
// keeps its box and shows it in one flat colour, without its text and its children.
function maskStyle(selectors: readonly string[]): string {
	if (selectors.length === 0) return '';
	const each = (suffix: string): string => selectors.map((selector) => `${selector}${suffix}`).join(', ');
	return (
		`${each('')} { background: #f0f !important; color: transparent !important; } ` +
		`${each(' *')} { visibility: hidden !important; }`
	);
}

export async function settle(page: Page): Promise<void> {
	await page.evaluate(async () => {
		const finished = Promise.all(
			document.getAnimations().map((animation) => animation.finished.catch(() => undefined)),
		);
		await Promise.race([finished, new Promise((resolve) => setTimeout(resolve, 2000))]);
		await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
	});
}

export async function gotoStory(page: Page, storyId: string, options: { args?: string } = {}): Promise<void> {
	const separator = storyId.indexOf('--');
	if (separator < 1) throw new Error(`Not a story id: ${storyId}`);
	const route = `/test/${storyId.slice(0, separator)}/${storyId.slice(separator + 2)}`;
	const query = options.args ? `?${new URLSearchParams({ args: options.args })}` : '';

	await page.goto(route + query);
	await page.locator(`${STORY_ROOT}[data-test-ready]`).waitFor();
	await page.evaluate(() => document.fonts.ready);
}

async function runAxe(page: Page, selector: string | undefined, options: Record<string, unknown>) {
	const loaded = await page.evaluate(() => 'axe' in window);
	if (!loaded) await page.addScriptTag({ path: AXE_SOURCE });

	const result = await page.evaluate(
		async ([context, runOptions]) => {
			type AxeResults = { passes: unknown[]; violations: AxeViolation[] };
			const axe = (window as unknown as { axe: { run: (c: unknown, o: unknown) => Promise<AxeResults> } }).axe;
			const { violations, passes } = await axe.run(context ?? document, runOptions);
			return {
				passes: passes.length,
				violations: violations.map((violation) => ({
					id: violation.id,
					impact: violation.impact,
					help: violation.help,
					helpUrl: violation.helpUrl,
					nodes: violation.nodes.map((node) => ({ target: node.target, failureSummary: node.failureSummary })),
				})),
			};
		},
		[selector ?? null, options] as const,
	);

	a11yLogs.get(test.info().testId)?.push({ context: selector ?? 'document', ...result });

	return result;
}

export async function recordA11y(page: Page, selector?: string, options: Record<string, unknown> = {}): Promise<void> {
	await runAxe(page, selector, options);
}

export async function checkA11y(page: Page, selector?: string, options: Record<string, unknown> = {}): Promise<void> {
	const result = await runAxe(page, selector, options);
	const summary = result.violations
		.map(
			(violation: AxeViolation) =>
				`${violation.id} (${violation.impact ?? 'no impact'}): ${violation.help}\n` +
				violation.nodes.map((node) => `    ${JSON.stringify(node.target)}`).join('\n'),
		)
		.join('\n');
	expect(result.violations, `Accessibility violations in ${selector ?? 'the document'}:\n${summary}`).toHaveLength(0);
}

// A hover-opened navigation menu sets pointer-events: none on its list while the pointer aims at the
// popup, as Base UI does, so Playwright's hover() waits for the next trigger to take pointer events
// forever. A user moves the mouse there; the moves on the way end the aim and release the list.
export async function moveMouseTo(page: Page, selector: string, steps = 8): Promise<void> {
	const box = await page.locator(selector).boundingBox();
	if (box === null) throw new Error(`${selector} has no box to move to`);
	await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps });
}

// Playwright's force click still clicks a point on screen, so it lands on whatever covers the element.
export async function forceClick(locator: Locator): Promise<void> {
	await locator.evaluate((element) => {
		const box = element.getBoundingClientRect();
		const init = {
			bubbles: true,
			cancelable: true,
			composed: true,
			view: window,
			button: 0,
			clientX: box.left + box.width / 2,
			clientY: box.top + box.height / 2,
		};
		element.dispatchEvent(new PointerEvent('pointerdown', { ...init, pointerId: 1, pointerType: 'mouse', buttons: 1 }));
		element.dispatchEvent(new MouseEvent('mousedown', { ...init, buttons: 1 }));
		element.dispatchEvent(new PointerEvent('pointerup', { ...init, pointerId: 1, pointerType: 'mouse' }));
		element.dispatchEvent(new MouseEvent('mouseup', init));
		element.dispatchEvent(new MouseEvent('click', init));
	});
}

export async function caretToEnd(locator: Locator): Promise<void> {
	await locator.evaluate((element) => {
		if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) {
			try {
				element.setSelectionRange(element.value.length, element.value.length);
			} catch {
				// Chromium throws on setSelectionRange for input types such as email and number.
			}
			return;
		}
		const range = document.createRange();
		range.selectNodeContents(element);
		range.collapse(false);
		const selection = window.getSelection();
		selection?.removeAllRanges();
		selection?.addRange(range);
	});
}

export interface SubmenuFrame {
	readonly side: string | null;
	readonly left: number;
	readonly triggerRight: number;
}

// Samples every frame as it was painted (after its animation-frame callbacks, where a zoneless app
// renders), from the first frame a submenu shows until `ms` later, where it is
// laid out (its positioner's box, which leaves out the popup's enter animation) against the right
// edge of its trigger.
export async function recordSubmenuFrames(page: Page, submenu: string, trigger: string, ms = 300): Promise<void> {
	await page.evaluate(
		({ submenu, trigger, ms }) => {
			const frames: SubmenuFrame[] = [];
			const record = { frames, done: false };
			(window as unknown as { __submenuFrames: typeof record }).__submenuFrames = record;
			let shownAt: number | null = null;
			const sample = () => {
				const element = document.querySelector<HTMLElement>(submenu);
				const anchor = document.querySelector<HTMLElement>(trigger);
				const positioner = element?.closest<HTMLElement>('[data-brn-popover-positioner]') ?? null;
				if (
					element !== null &&
					positioner !== null &&
					anchor !== null &&
					!positioner.hasAttribute('data-anchor-hidden')
				) {
					shownAt ??= performance.now();
					frames.push({
						side: element.getAttribute('data-side'),
						left: Math.round(positioner.getBoundingClientRect().left),
						triggerRight: Math.round(anchor.getBoundingClientRect().right),
					});
				}
				if (shownAt === null || performance.now() - shownAt < ms) afterPaint(sample);
				else record.done = true;
			};
			const afterPaint = (read: () => void) => requestAnimationFrame(() => setTimeout(read));
			afterPaint(sample);
		},
		{ submenu, trigger, ms },
	);
}

export async function submenuFrames(page: Page): Promise<SubmenuFrame[]> {
	type Record = { frames: SubmenuFrame[]; done: boolean };
	await page.waitForFunction(() => (window as unknown as { __submenuFrames: Record }).__submenuFrames.done);
	return page.evaluate(() => (window as unknown as { __submenuFrames: Record }).__submenuFrames.frames);
}

export const FRAME_MS = 1000 / 60;

export interface AnimationStepper {
	frame: number;
	time: number;
	held: boolean;
	running: boolean;
	readonly afterPaint: ((frame: number, time: number) => void)[];
}

declare global {
	interface Window {
		__stepper: AnimationStepper;
	}
}

// Takes the clock of every Web Animation and CSS transition in the page: each animation is paused
// when it first appears and moved on by exactly one 60 Hz frame per animation frame, and finished
// when it reaches its end. A frame-by-frame test then sees the same frames however fast the machine
// is. `held` stops the clock while a test acts between two frames; `running = false` hands every
// animation back to the real clock. The listeners run after each frame is painted.
export async function stepAnimationFrames(page: Page): Promise<void> {
	await page.evaluate((frameMs) => {
		const stepper: AnimationStepper = { frame: 0, time: 0, held: false, running: true, afterPaint: [] };
		window.__stepper = stepper;
		const clock = new Map<Animation, number>();
		const tick = () => {
			if (!stepper.running) {
				for (const animation of clock.keys()) animation.play();
				clock.clear();
				return;
			}
			for (const animation of document.getAnimations()) {
				if (clock.has(animation) || animation.playState === 'finished' || animation.playState === 'idle') continue;
				animation.pause();
				clock.set(animation, 0);
			}
			if (!stepper.held) {
				stepper.frame += 1;
				stepper.time += frameMs;
				for (const [animation, time] of clock) {
					const end = Number(animation.effect?.getComputedTiming().endTime ?? 0);
					if (animation.playState === 'idle' || time + frameMs >= end) {
						if (animation.playState !== 'idle') animation.finish();
						clock.delete(animation);
					} else {
						clock.set(animation, time + frameMs);
						animation.currentTime = time + frameMs;
					}
				}
			}
			const { frame, time } = stepper;
			setTimeout(() => {
				for (const listener of stepper.afterPaint) listener(frame, time);
			});
			requestAnimationFrame(tick);
		};
		requestAnimationFrame(tick);
	}, FRAME_MS);
}
