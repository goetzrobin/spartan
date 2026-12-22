import { afterEach, describe, expect, it, vi } from 'vitest';
import {
	engineOfThread,
	HeavyThread,
	LightThread,
	median,
	mountThread,
	percentile,
	PlainStream,
	ScrollerStream,
	timed,
	type PerfThread,
} from './brn-message-scroller-perf-fixture.test';
import { frame } from './brn-message-scroller-testing.test';
import { brnMessageScrollerResolve, brnMessageScrollerScrollableOf } from './model/brn-message-scroller-geometry';

const FRAME_BUDGET = 16;
const STEPS = 120;
const PRIOR_TURNS = 150;
const STREAM_CHUNKS = 60;

function scrollCommitCosts(thread: PerfThread<unknown>, iterations: number): number[] {
	const engine = engineOfThread(thread.fixture);
	const commit = () => {
		const state = engine.machine();
		const measured = engine.measure();
		if (state.kind === 'destroyed' || measured === null) throw new Error('the scroller measured nothing');
		const layout = brnMessageScrollerResolve(measured, state.messages);
		brnMessageScrollerScrollableOf(layout, state.settings.scrollEdgeThreshold);
	};
	for (let warmUp = 0; warmUp < 20; warmUp += 1) commit();
	return Array.from({ length: iterations }, (_, iteration) => {
		thread.viewport.scrollTop = 1000 + (iteration % 2);
		return timed(commit);
	});
}

async function scrollHandlerCosts(thread: PerfThread<LightThread | HeavyThread>): Promise<number[]> {
	const { fixture, viewport } = thread;
	fixture.componentInstance.provider().observeVisibility();
	const costs: number[] = [];
	const max = viewport.scrollHeight - viewport.clientHeight;
	for (let step = 1; step <= STEPS; step += 1) {
		viewport.scrollTop = Math.round((max * step) / STEPS);
		costs.push(timed(() => viewport.dispatchEvent(new Event('scroll', { bubbles: true }))));
		fixture.detectChanges();
		await frame();
	}
	expect(viewport.scrollTop).toBe(max);
	return costs;
}

async function streamCosts(
	thread: PerfThread<ScrollerStream | PlainStream>,
	follow: (viewport: HTMLElement) => void,
): Promise<number[]> {
	const { fixture, viewport } = thread;
	const costs: number[] = [];
	for (let chunk = 2; chunk <= STREAM_CHUNKS; chunk += 1) {
		const frameWork: number[] = [];
		const request = window.requestAnimationFrame.bind(window);
		const spy = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) =>
			request((time) => {
				frameWork.push(
					timed(() => {
						callback(time);
					}),
				);
			}),
		);
		const commit = timed(() => {
			fixture.componentInstance.chunks.set(chunk);
			fixture.detectChanges();
			follow(viewport);
		});
		await frame();
		await frame();
		spy.mockRestore();
		costs.push(frameWork.reduce((sum, cost) => sum + cost, commit));
	}
	return costs;
}

afterEach(() => {
	vi.restoreAllMocks();
});

describe('BrnMessageScroller at scale against the shadcn performance tests', () => {
	it('Layer 1 — getContentBottom scan stays sub-frame as message count grows [msc-88]', async () => {
		const medians: number[] = [];
		for (const count of [100, 500, 1000, 2000]) {
			const thread = await mountThread(LightThread, count);
			medians.push(median(scrollCommitCosts(thread, 200)));
			thread.fixture.destroy();
		}
		expect(medians.at(-1)).toBeLessThan(FRAME_BUDGET);
	});

	it('Layer 2 — real top-to-bottom scroll on 1000 messages holds frame budget [msc-89]', async () => {
		const costs = await scrollHandlerCosts(await mountThread(LightThread, 1000));
		expect(median(costs)).toBeLessThan(FRAME_BUDGET);
		expect(percentile(costs, 95)).toBeLessThan(FRAME_BUDGET * 2);
	});

	it('Regression guard — one scroll commit does O(items) layout reads, not O(items^2) [msc-90]', async () => {
		const items = 2000;
		const { viewport } = await mountThread(LightThread, items);
		const reads = vi.spyOn(Element.prototype, 'getBoundingClientRect');

		viewport.scrollTop = 1234;
		viewport.dispatchEvent(new Event('scroll', { bubbles: true }));

		expect(reads.mock.calls.length).toBeGreaterThanOrEqual(items);
		expect(reads.mock.calls.length / items).toBeLessThan(4);
	});

	it('Layer 3 — streaming a heavy reply: scroller overhead vs plain baseline [msc-91]', async () => {
		const plain = await mountThread(PlainStream, PRIOR_TURNS);
		const baseline = median(
			await streamCosts(plain, (viewport) => {
				viewport.scrollTop = viewport.scrollHeight;
			}),
		);
		plain.fixture.destroy();

		const thread = await mountThread(ScrollerStream, PRIOR_TURNS);
		const scroller = median(await streamCosts(thread, () => undefined));
		const { scrollHeight, clientHeight, scrollTop } = thread.viewport;

		expect(scrollHeight - clientHeight - scrollTop).toBeLessThanOrEqual(1);
		expect(scroller).toBeLessThan(FRAME_BUDGET);
		expect(scroller - baseline).toBeLessThan(FRAME_BUDGET);
	});

	it('Layer 1 (heavy markdown) — commit cost over full markdown subtrees [msc-92]', async () => {
		const medians: number[] = [];
		for (const turns of [50, 150, 300]) {
			const thread = await mountThread(HeavyThread, turns);
			medians.push(median(scrollCommitCosts(thread, 150)));
			thread.fixture.destroy();
		}
		expect(medians.at(-1)).toBeLessThan(FRAME_BUDGET);
	});

	it('Layer 2 (heavy markdown) — real scroll over 300 markdown turns [msc-93]', async () => {
		const costs = await scrollHandlerCosts(await mountThread(HeavyThread, 300));
		expect(median(costs)).toBeLessThan(FRAME_BUDGET);
		expect(percentile(costs, 95)).toBeLessThan(FRAME_BUDGET * 2);
	});
});
