import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports } from '../index';
import { find, get, settle, until, wait } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<style>
			@keyframes brn-test-select-enter {
				from {
					opacity: 0;
				}
			}
			@keyframes brn-test-select-exit {
				to {
					opacity: 0;
				}
			}
			.animated[data-open] {
				animation: brn-test-select-enter 200ms !important;
			}
			.animated[data-ending-style] {
				animation: brn-test-select-exit 200ms !important;
			}
		</style>
		<div
			brnSelect
			[open]="open()"
			itemsMounted="on-open"
			[keepMounted]="keepMounted()"
			(openChangeDetails)="details($event)"
			(openChangeComplete)="completed.push($event)"
		>
			<button brnSelectTrigger data-testid="trigger">Pick</button>
			<div brnSelectPopup *brnSelectPortal data-testid="popup" [class.animated]="animated()">
				<div brnSelectItem value="a">a</div>
			</div>
		</div>
	`,
})
class CompleteHost {
	public readonly open = signal(false);
	public readonly animated = signal(false);
	public readonly keepMounted = signal(false);
	public readonly asked = signal<((details: BrnPopoverChangeDetails) => Promise<void> | void) | null>(null);
	public readonly completed: boolean[] = [];

	protected details(details: BrnPopoverChangeDetails): void {
		const asked = this.asked();
		if (asked === null) this.open.set(details.open);
		else void asked(details);
	}
}

type Fixture = ComponentFixture<CompleteHost>;

const AWAITED_MS = 50;
const animating = () =>
	get('popup')
		.getAnimations()
		.some((animation) => animation.playState === 'running');

async function render(setup: (host: CompleteHost) => void): Promise<Fixture> {
	const fixture = TestBed.createComponent(CompleteHost);
	setup(fixture.componentInstance);
	await settle(fixture);
	return fixture;
}

async function openedAt(setup: (host: CompleteHost) => void): Promise<Fixture> {
	const fixture = await render((host) => {
		host.open.set(true);
		setup(host);
	});
	await until(fixture, () => expect(fixture.componentInstance.completed).toEqual([true]));
	return fixture;
}

describe('SelectRoot.test.tsx › popupConformanceTests on the rewrite, openChangeComplete', () => {
	it('is not called on mount when closed [sel-451]', async () => {
		const fixture = await render(() => undefined);
		await wait(100);

		expect(fixture.componentInstance.completed).toEqual([]);
	});

	it('is called on open when there is no enter animation [sel-452]', async () => {
		const fixture = await render(() => undefined);
		fixture.componentInstance.open.set(true);
		await until(fixture, () => expect(fixture.componentInstance.completed).not.toEqual([]));
		await wait(100);

		expect(fixture.componentInstance.completed).toEqual([true]);
	});

	it('is called on close when there is no exit animation [sel-453]', async () => {
		const fixture = await openedAt(() => undefined);
		fixture.componentInstance.open.set(false);
		await until(fixture, () => expect(find('popup')).toBeNull());
		await wait(100);

		expect(fixture.componentInstance.completed).toEqual([true, false]);
	});

	it('is called on open once the enter animation finishes [sel-455]', async () => {
		const fixture = await render((host) => host.animated.set(true));
		const { completed, open } = fixture.componentInstance;
		open.set(true);
		await until(fixture, () => {
			expect(animating()).toBe(true);
			expect(completed).toEqual([]);
		});
		await until(fixture, () => expect(completed).toEqual([true]));

		expect(animating()).toBe(false);
	});

	it('is called on close once the exit animation finishes [sel-456]', async () => {
		const fixture = await openedAt((host) => host.animated.set(true));
		const { completed, open } = fixture.componentInstance;
		open.set(false);
		await until(fixture, () => {
			expect(get('popup').hasAttribute('data-ending-style')).toBe(true);
			expect(animating()).toBe(true);
			expect(completed).toEqual([true]);
		});
		await until(fixture, () => expect(find('popup')).toBeNull());

		expect(completed).toEqual([true, false]);
	});

	it('is not called on close when openChangeDetails prevents unmounting after an await [sel-454]', async () => {
		const fixture = await openedAt((host) => {
			host.animated.set(true);
			host.asked.set(async (details) => {
				host.open.set(details.open);
				await Promise.resolve();
				details.preventUnmountOnClose();
			});
		});
		await userEvent.keyboard('{Escape}');
		await until(fixture, () => expect(get('popup').hasAttribute('data-ending-style')).toBe(true));
		await wait(400);
		await settle(fixture);

		expect(fixture.componentInstance.completed).toEqual([true]);
		expect(find('popup')).not.toBeNull();
	});

	it.each([
		{ name: 'one close', closes: 1, synchronous: false },
		{ name: 'a second close during the wait', closes: 2, synchronous: false },
		{ name: 'a synchronous request and a second close during the wait', closes: 2, synchronous: true },
	])(
		'keeps a controlled popup from finishing its close when it prevents unmounting after an await, with $name [sel-442]',
		async ({ closes, synchronous }) => {
			const asked: boolean[] = [];
			const fixture = await openedAt((host) => {
				host.asked.set(async (details) => {
					asked.push(details.open);
					if (asked.length > 1) return;
					if (synchronous) details.preventUnmountOnClose();
					await wait(AWAITED_MS);
					if (!synchronous) details.preventUnmountOnClose();
					host.open.set(false);
				});
			});
			for (let close = 0; close < closes; close++) await userEvent.keyboard('{Escape}');
			expect(asked).toEqual(Array(closes).fill(false));
			await until(fixture, () => expect(get('trigger').hasAttribute('data-popup-open')).toBe(false));
			await wait(100);
			await settle(fixture);

			expect(fixture.componentInstance.completed).toEqual([true]);
			expect(find('popup')).not.toBeNull();
		},
	);

	it('hides the kept-mounted popup once the exit animation finishes [sel-458]', async () => {
		const fixture = await openedAt((host) => {
			host.animated.set(true);
			host.keepMounted.set(true);
		});
		fixture.componentInstance.open.set(false);
		await until(fixture, () => {
			expect(get('popup').hasAttribute('data-ending-style')).toBe(true);
			expect(get('popup').getAnimations()).not.toHaveLength(0);
			expect(get('popup').checkVisibility()).toBe(true);
		});
		await until(fixture, () => expect(get('popup').checkVisibility()).toBe(false));
	});
});
