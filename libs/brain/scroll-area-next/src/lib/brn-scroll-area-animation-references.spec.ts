import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BrnScrollAreaImports } from '../index';
import { BrnScrollArea } from './brn-scroll-area';
import { pathsTo } from './brn-scroll-area-references.test';
import { byTestId, settle } from './brn-scroll-area-testing.test';

@Component({
	imports: [BrnScrollAreaImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnScrollArea>
			<div brnScrollAreaViewport data-testid="viewport">
				<div data-testid="target"></div>
				<div data-testid="paused"></div>
			</div>
		</div>
	`,
})
class AnimatedArea {
	public readonly root = viewChild.required(BrnScrollArea);
}

function pausedAnimation(element: HTMLElement): Animation {
	const animation = element.animate({ opacity: [0, 1] }, { duration: 1000, fill: 'forwards' });
	animation.pause();
	return animation;
}

describe('BrnScrollAreaViewport animation references', () => {
	afterEach(() => vi.restoreAllMocks());

	it('releases a completed animation target while another animation is paused [sa-95]', async () => {
		const all = vi.spyOn(Promise, 'all');
		const fixture = TestBed.createComponent(AnimatedArea);
		const target = byTestId('target');
		const finished = pausedAnimation(target);
		const paused = pausedAnimation(byTestId('paused'));
		const waitsForPaused = vi.spyOn(paused.finished, 'then');
		await settle(fixture);
		await vi.waitFor(() => expect(all.mock.calls.some(([waits]) => [...waits].length === 2)).toBe(true));
		const wait = all.mock.calls.findIndex(([waits]) => [...waits].length === 2);

		const { effect } = finished;
		if (effect === null) throw new Error('The animation of the target has no effect.');
		finished.finish();
		await finished.finished;
		await settle(fixture);
		target.remove();

		const root = fixture.componentInstance.root();
		const executor: unknown = Reflect.get(root, '_time');
		expect(executor).toBeInstanceOf(Object);
		expect(waitsForPaused).toHaveBeenCalled();
		const kept = {
			executor,
			machine: root.machine(),
			waits: all.mock.calls[wait]?.[0],
			outcome: all.mock.results[wait]?.value,
			callbacks: waitsForPaused.mock.calls,
		};
		expect(await pathsTo([byTestId('viewport')], { executor })).not.toEqual([]);
		expect(await pathsTo([target, finished, effect], kept)).toEqual([]);
		expect(paused.playState).toBe('paused');
	});

	it('finds a reference in every place it follows, so the check above can fail', async () => {
		const target = document.createElement('div');
		class Hidden {
			readonly #target = target;

			public same(other: Element): boolean {
				return other === this.#target;
			}
		}
		expect(
			await pathsTo([target], {
				field: { kept: [target] },
				map: new Map([['key', { target }]]),
				promise: Promise.resolve(target),
				closure: () => target,
				hidden: new Hidden(),
				getter: {
					get target() {
						return target;
					},
				},
				nothing: { other: document.createElement('div') },
			}),
		).toHaveLength(6);
	});
});
