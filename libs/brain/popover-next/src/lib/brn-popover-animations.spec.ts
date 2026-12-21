import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '../index';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [keepMounted]="keepMounted()" (openChangeComplete)="completed.push($event)">
			<button brnPopoverTrigger data-testid="trigger">Open</button>
			<div brnPopoverPopup *brnPopoverPortal class="panel" data-testid="content">
				Animated
				<span class="slow-child">Child</span>
			</div>
		</div>
	`,
})
class AnimatedHost {
	public readonly keepMounted = signal(false);
	public readonly completed: boolean[] = [];
}

function content(): HTMLElement | null {
	return document.querySelector<HTMLElement>('[data-testid="content"]');
}

async function frames(fixture: ComponentFixture<unknown>, count = 3): Promise<void> {
	for (let pass = 0; pass < count; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

function ownAnimations(element: Element | null = content()): Animation[] {
	return element?.getAnimations() ?? [];
}

async function finishTransitions(
	fixture: ComponentFixture<unknown>,
	element: Element | null = content(),
): Promise<void> {
	const running = ownAnimations(element);
	expect(running.length).toBeGreaterThan(0);
	running.forEach((animation) => animation.finish());
	await frames(fixture);
}

async function finishRunning(fixture: ComponentFixture<unknown>): Promise<void> {
	ownAnimations().forEach((animation) => animation.finish());
	await frames(fixture);
}

async function openAndSettle(fixture: ComponentFixture<unknown>): Promise<void> {
	await pressTrigger(fixture);
	await frames(fixture);
	await finishTransitions(fixture);
}

async function pressTrigger(fixture: ComponentFixture<unknown>): Promise<void> {
	const trigger = document.querySelector<HTMLElement>('[data-testid="trigger"]');
	trigger?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' }));
	trigger?.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
	fixture.detectChanges();
	await fixture.whenStable();
}

function watchStartingStyle(): { seen: () => number; stop: () => void } {
	let seen = 0;
	const starting = (node: Node) =>
		node instanceof Element && node.matches('[data-testid="content"][data-starting-style]');
	const observer = new MutationObserver((records) => {
		for (const record of records) {
			if (record.attributeName === 'data-starting-style' && starting(record.target)) seen++;
			seen += Array.from(record.addedNodes).filter(starting).length;
		}
	});
	observer.observe(document.body, { subtree: true, childList: true, attributes: true });
	return { seen: () => seen, stop: () => observer.disconnect() };
}

// The test setup turns transitions off for every element; this popup needs a real one.
const css = `
	.panel { transition: opacity 60s !important; }
	.panel[data-starting-style], .panel[data-ending-style] { opacity: 0; }
	.slow-child { transition: color 120s !important; }
	.panel[data-ending-style] .slow-child { color: red; }
`;

describe.each(brnChangeDetectionModes)('BrnPopover animations (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	const style = document.createElement('style');

	beforeAll(() => {
		style.textContent = css;
		document.head.append(style);
	});

	afterAll(() => {
		style.remove();
	});

	async function create(): Promise<ComponentFixture<AnimatedHost>> {
		const fixture = TestBed.createComponent(AnimatedHost);
		await frames(fixture);
		return fixture;
	}

	it('starts the enter transition from data-starting-style and completes when it ends [conformance-28]', async () => {
		const fixture = await create();
		const watcher = watchStartingStyle();
		await pressTrigger(fixture);
		await frames(fixture);
		expect(watcher.seen()).toBeGreaterThan(0);
		expect(content()?.hasAttribute('data-starting-style')).toBe(false);
		expect(fixture.componentInstance.completed).toEqual([]);
		await finishTransitions(fixture);
		expect(fixture.componentInstance.completed).toEqual([true]);
		watcher.stop();
	});

	it('keeps the popup with data-ending-style until the exit transition ends, then removes it [root-1, conformance-29, old-pop-6]', async () => {
		const fixture = await create();
		await openAndSettle(fixture);
		await pressTrigger(fixture);
		await frames(fixture, 2);
		expect(content()?.hasAttribute('data-ending-style')).toBe(true);
		expect(fixture.componentInstance.completed).toEqual([true]);
		await frames(fixture);
		expect(content()).not.toBeNull();
		await finishTransitions(fixture);
		expect(content()).toBeNull();
		expect(fixture.componentInstance.completed).toEqual([true, false]);
	});

	it('removes the popup when its own exit transition ends, without waiting for a longer one in a child', async () => {
		const fixture = await create();
		await openAndSettle(fixture);
		await pressTrigger(fixture);
		await frames(fixture, 2);
		const child = content()?.querySelector('.slow-child') ?? null;
		const childRunning = ownAnimations(child);
		expect(childRunning.length).toBeGreaterThan(0);
		await finishTransitions(fixture);
		expect(content()).toBeNull();
		expect(childRunning.some((animation) => animation.playState === 'finished')).toBe(false);
		expect(fixture.componentInstance.completed).toEqual([true, false]);
	});

	it('still removes the popup when its exit transition is cancelled', async () => {
		const fixture = await create();
		await openAndSettle(fixture);
		await pressTrigger(fixture);
		await frames(fixture, 2);
		const running = ownAnimations();
		expect(running.length).toBeGreaterThan(0);
		running.forEach((animation) => animation.cancel());
		await frames(fixture);
		expect(content()).toBeNull();
		expect(fixture.componentInstance.completed).toEqual([true, false]);
	});

	it('waits again for the enter animation that replaces a cancelled one before it completes', async () => {
		const fixture = await create();
		await pressTrigger(fixture);
		await frames(fixture, 2);
		const element = content();
		const running = element?.getAnimations() ?? [];
		expect(running.length).toBeGreaterThan(0);
		running.forEach((animation) => animation.cancel());
		const replacement = element?.animate([{ opacity: 0 }, { opacity: 1 }], 60_000);
		await frames(fixture);
		expect(fixture.componentInstance.completed).toEqual([]);
		replacement?.finish();
		await frames(fixture);
		expect(fixture.componentInstance.completed).toEqual([true]);
	});

	it('waits again for the exit animation that replaces a cancelled one before it removes the popup', async () => {
		const fixture = await create();
		await openAndSettle(fixture);
		await pressTrigger(fixture);
		await frames(fixture, 2);
		const element = content();
		const running = ownAnimations(element);
		expect(running.length).toBeGreaterThan(0);
		running.forEach((animation) => animation.cancel());
		const replacement = element?.animate([{ opacity: 1 }, { opacity: 0 }], 60_000);
		await frames(fixture);
		expect(content()).toBe(element);
		expect(fixture.componentInstance.completed).toEqual([true]);
		replacement?.finish();
		await frames(fixture);
		expect(content()).toBeNull();
		expect(fixture.componentInstance.completed).toEqual([true, false]);
	});

	it('holds the last exit keyframe while closing and restores the fill mode on reopen [old-pop-7]', async () => {
		const fixture = await create();
		await openAndSettle(fixture);
		content()?.style.setProperty('animation-fill-mode', 'backwards');
		await pressTrigger(fixture);
		await frames(fixture, 1);
		expect(content()?.style.animationFillMode).toBe('forwards');
		await pressTrigger(fixture);
		await frames(fixture);
		expect(content()?.style.animationFillMode).toBe('backwards');
	});

	it('keeps the popup open when it is reopened during the exit transition [old-pop-8]', async () => {
		const fixture = await create();
		await openAndSettle(fixture);
		await pressTrigger(fixture);
		await frames(fixture, 1);
		await pressTrigger(fixture);
		await frames(fixture);
		await finishRunning(fixture);
		expect(content()).not.toBeNull();
		expect(content()?.hasAttribute('data-ending-style')).toBe(false);
	});

	it('does nothing in the frame after opening when the popover was destroyed in between', async () => {
		const fixture = await create();
		await pressTrigger(fixture);
		fixture.destroy();
		await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
		expect(content()).toBeNull();
	});

	it('starts the enter transition once on each reopening of a kept-mounted popup [transition-1]', async () => {
		const fixture = await create();
		fixture.componentInstance.keepMounted.set(true);
		await frames(fixture);
		await pressTrigger(fixture);
		await frames(fixture);
		await finishRunning(fixture);
		const element = content();
		await pressTrigger(fixture);
		await frames(fixture);
		await finishRunning(fixture);
		const watcher = watchStartingStyle();
		await pressTrigger(fixture);
		await frames(fixture);
		await finishRunning(fixture);
		expect(content()).toBe(element);
		expect(watcher.seen()).toBe(1);
		watcher.stop();
	});
});
