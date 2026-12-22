import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { find, get, settle, until } from './brn-menu-testing.test';

interface PopupPhase {
	readonly open: boolean;
	readonly starting: boolean;
}

const cycleCss = `
	.brn-menu-cycle { opacity: 0; transition: opacity 10s linear !important; }
	.brn-menu-cycle[data-open]:not([data-starting-style]) { opacity: 1; }
`;

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div #box data-testid="container">
			<div
				brnMenu
				[open]="controlled() ? open() : undefined"
				[defaultOpen]="defaultOpen()"
				[keepMounted]="keepMounted()"
				(openChange)="open.set($event)"
				(openChangeComplete)="completed.push($event)"
			>
				<button brnMenuTrigger data-testid="trigger">Toggle</button>
				<div
					brnMenuPopup
					*brnMenuPortal="let ctx; container: inContainer() ? box : null"
					class="brn-menu-cycle"
					data-testid="menu"
				>
					<button brnMenuItem>Item</button>
				</div>
			</div>
		</div>
	`,
})
class CycleHost {
	public readonly controlled = signal(false);
	public readonly defaultOpen = signal(false);
	public readonly keepMounted = signal(false);
	public readonly inContainer = signal(false);
	public readonly open = signal(false);
	public readonly completed: boolean[] = [];
}

const CASES = [false, true].flatMap((controlled) =>
	[false, true].flatMap((keepMounted) =>
		[false, true].flatMap((defaultOpen) =>
			[false, true].map((inContainer) => ({ controlled, keepMounted, defaultOpen, inContainer })),
		),
	),
);

describe('BrnMenu popup transition cycles', () => {
	let fixture: ComponentFixture<CycleHost>;
	let host: CycleHost;
	let observer: MutationObserver;
	let phases: PopupPhase[];
	const style = document.createElement('style');

	beforeAll(() => {
		style.textContent = cycleCss;
		document.head.append(style);
	});

	afterAll(() => {
		style.remove();
	});

	afterEach(() => {
		observer.disconnect();
		fixture.destroy();
	});

	function record(): void {
		const popup = find('menu');
		if (popup === null) return;
		const phase = { open: popup.hasAttribute('data-open'), starting: popup.hasAttribute('data-starting-style') };
		const previous = phases.at(-1);
		if (previous?.open !== phase.open || previous.starting !== phase.starting) phases.push(phase);
	}

	async function finished(open: boolean): Promise<void> {
		await until(fixture, () => {
			for (const animation of get('menu').getAnimations()) animation.finish();
			expect(host.completed).toEqual([open]);
		});
	}

	async function openMenu(): Promise<void> {
		phases = [];
		host.completed.length = 0;
		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(get('menu').getAnimations().length).toBeGreaterThan(0);
		});
		expect(host.completed).toEqual([]);
		await finished(true);
		expect(get('menu').getAnimations()).toHaveLength(0);
		expect(phases.filter((phase) => phase.open)).toEqual([
			{ open: true, starting: true },
			{ open: true, starting: false },
		]);
	}

	async function closeAndReopen(keepMounted: boolean): Promise<void> {
		host.completed.length = 0;
		const popup = get('menu');
		await userEvent.keyboard('{Escape}');
		await until(fixture, () => {
			expect(popup.getAnimations().length).toBeGreaterThan(0);
		});
		expect(host.completed).toEqual([]);
		await until(fixture, () => {
			for (const animation of popup.getAnimations()) animation.finish();
			expect(host.completed).toEqual([false]);
		});
		expect(popup.isConnected).toBe(keepMounted);
		await openMenu();
	}

	it.each(CASES)(
		'starts each opening once (controlled=$controlled, keepMounted=$keepMounted, defaultOpen=$defaultOpen, inContainer=$inContainer) [menu-458]',
		async ({ controlled, keepMounted, defaultOpen, inContainer }) => {
			phases = [];
			observer = new MutationObserver(record);
			observer.observe(document.body, { subtree: true, childList: true, attributes: true });
			fixture = TestBed.createComponent(CycleHost);
			host = fixture.componentInstance;
			host.controlled.set(controlled);
			host.defaultOpen.set(defaultOpen);
			host.open.set(defaultOpen);
			host.keepMounted.set(keepMounted);
			host.inContainer.set(inContainer);
			await settle(fixture);

			if (defaultOpen) {
				await until(fixture, () => {
					expect(host.completed).toEqual([true]);
				});
				expect(phases).toEqual([{ open: true, starting: false }]);
			} else {
				await openMenu();
			}
			expect(get('menu').closest('[data-testid="container"]') !== null).toBe(inContainer);

			await closeAndReopen(keepMounted);
			if (defaultOpen && keepMounted) await closeAndReopen(keepMounted);

			host.completed.length = 0;
			const popup = get('menu');
			await userEvent.keyboard('{Escape}');
			await until(fixture, () => {
				expect(popup.getAnimations().length).toBeGreaterThan(0);
			});
			expect(host.completed).toEqual([]);
			phases = [];
			await userEvent.click(get('trigger'));
			await until(fixture, () => {
				expect(popup.hasAttribute('data-open')).toBe(true);
			});
			await until(fixture, () => {
				for (const animation of popup.getAnimations()) animation.finish();
				expect(host.completed).toEqual([true]);
			});
			expect(get('menu')).toBe(popup);
			expect(phases.some((phase) => phase.starting)).toBe(false);
			expect(popup.getAnimations()).toHaveLength(0);
		},
	);
});
