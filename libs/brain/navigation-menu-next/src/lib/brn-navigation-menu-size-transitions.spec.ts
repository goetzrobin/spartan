import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnNavigationMenuImports } from '../index';
import { find, get, settle } from './brn-navigation-menu-testing.test';

const OPEN_FOR_ANY_POINTER_SPEED = 60_000;

const SIZE_TRANSITION_STYLES = `
	.test-navigation-menu-popup {
		transition: width 100ms, height 100ms;
		width: var(--popup-width);
		height: var(--popup-height);
	}
`;

@Component({
	imports: [BrnNavigationMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<nav
			brnNavigationMenu
			[value]="value()"
			[keepMounted]="keepPopup()"
			[closeDelay]="closeDelay"
			style="display: block; width: max-content; margin: 40px 100px"
		>
			<ul brnNavigationMenuList style="display: flex; gap: 8px; list-style: none; margin: 0">
				<li brnNavigationMenuItem value="wide">
					<button brnNavigationMenuTrigger data-testid="wide">Wide</button>
					<ng-template brnNavigationMenuContent>
						<div style="width: 700px; height: 400px">Wide panel</div>
					</ng-template>
				</li>
				<li brnNavigationMenuItem value="narrow">
					<button brnNavigationMenuTrigger data-testid="narrow">Narrow</button>
					<ng-template brnNavigationMenuContent>
						<div data-testid="narrow-panel" style="width: 300px; height: 200px">Narrow panel</div>
					</ng-template>
				</li>
			</ul>
			<div
				*brnNavigationMenuPortal
				brnNavigationMenuPopup
				data-testid="popup"
				class="test-navigation-menu-popup"
				style="display: block"
			>
				<brn-navigation-menu-viewport />
			</div>
		</nav>
	`,
})
class SizedNavigationMenu {
	public readonly value = signal<string | null | undefined>(undefined);
	public readonly keepPopup = signal(false);
	public readonly closeDelay = OPEN_FOR_ANY_POINTER_SPEED;
}

function recordWidthWrites(popup: HTMLElement): { readonly writes: () => readonly string[]; stop(): void } {
	const values = [popup.style.getPropertyValue('--popup-width')];
	const observer = new MutationObserver(() => {
		const value = popup.style.getPropertyValue('--popup-width');
		if (values.at(-1) !== value) values.push(value);
	});
	observer.observe(popup, { attributes: true, attributeFilter: ['style'] });
	return { writes: () => values.slice(1), stop: () => observer.disconnect() };
}

describe('BrnNavigationMenu popup size transitions', () => {
	let fixture: ComponentFixture<SizedNavigationMenu>;
	let host: SizedNavigationMenu;
	const style = document.createElement('style');

	beforeEach(async () => {
		style.textContent = SIZE_TRANSITION_STYLES;
		document.head.append(style);
		fixture = TestBed.createComponent(SizedNavigationMenu);
		host = fixture.componentInstance;
		await settle(fixture);
	});

	afterEach(async () => {
		await userEvent.unhover(document.body);
		fixture.destroy();
		style.remove();
	});

	async function until(done: () => boolean): Promise<void> {
		for (let attempt = 0; attempt < 40 && !done(); attempt++) await settle(fixture, 25);
		expect(done()).toBe(true);
	}

	async function openedWide(): Promise<HTMLElement> {
		await until(() => find('popup')?.style.getPropertyValue('--popup-width') === 'auto');
		const popup = get('popup');
		expect(popup.offsetWidth).toBe(700);
		return popup;
	}

	it('transitions from the previous panel size when switching items by hover [nav-145]', async () => {
		await userEvent.hover(get('wide'));
		const popup = await openedWide();
		const widths = recordWidthWrites(popup);

		await userEvent.hover(get('narrow'));

		await until(() => find('narrow-panel') !== null && widths.writes().includes('auto'));
		widths.stop();
		expect(widths.writes()[0]).toBe('700px');
	});

	it('transitions from the previous panel size when the controlled value switches [nav-146]', async () => {
		host.value.set('wide');
		const popup = await openedWide();
		const widths = recordWidthWrites(popup);

		host.value.set('narrow');

		await until(() => find('narrow-panel') !== null && widths.writes().includes('auto'));
		widths.stop();
		expect(widths.writes()[0]).toBe('700px');
	});

	it('does not start from the closed panel size when reopening a kept-mounted popup [nav-147]', async () => {
		host.keepPopup.set(true);
		host.value.set('wide');
		const popup = await openedWide();

		host.value.set(null);
		await until(() => get('popup').closest<HTMLElement>('[data-brn-popover-positioner]')?.hidden === true);
		const widths = recordWidthWrites(popup);

		host.value.set('narrow');

		await until(() => find('narrow-panel') !== null && widths.writes().includes('auto'));
		widths.stop();
		expect(widths.writes()).not.toContain('700px');
	});
});
