import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnNavigationMenuImports } from '../index';
import { get, settle } from './brn-navigation-menu-testing.test';

const SHORT_EXIT_MS = 325;
const WAIT = { timeout: 2000, interval: 5 };

const scopedPopupAnimation = [
	'.test-popup { transition-property: opacity, transform, width, height !important;',
	'transition-duration: 350ms !important; transition-timing-function: cubic-bezier(0.22, 1, 0.36, 1) !important }',
	'.test-popup[data-starting-style], .test-popup[data-ending-style] { opacity: 0; transform: scale(0.9) }',
	'.test-popup[data-ending-style] { transition-property: opacity, transform !important;',
	'transition-duration: 150ms !important; transition-timing-function: ease !important }',
	'.test-content { transition: opacity 175ms ease, transform 350ms cubic-bezier(0.4, 0, 0.2, 1) !important }',
	'.test-content[data-starting-style], .test-content[data-ending-style] { opacity: 0 }',
].join(' ');

@Component({
	imports: [BrnNavigationMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<nav
			brnNavigationMenu
			[keepMounted]="keepPopup()"
			(openChangeComplete)="completed($event)"
			style="display: block; width: max-content; margin: 40px 20px"
		>
			<ul brnNavigationMenuList style="display: flex; gap: 8px; list-style: none; margin: 0">
				<li brnNavigationMenuItem value="product">
					<button brnNavigationMenuTrigger data-testid="product">Product</button>
					<ng-template brnNavigationMenuContent>
						<div brnNavigationMenuContentElement class="test-content">
							<div style="width: 675px; height: 220px">Product panel</div>
						</div>
					</ng-template>
				</li>
				<li brnNavigationMenuItem>
					<a brnNavigationMenuLink href="#top-level-link" data-testid="top-level-link">Top level link</a>
				</li>
				<li brnNavigationMenuItem value="learn">
					<button brnNavigationMenuTrigger data-testid="learn">Learn</button>
					<ng-template brnNavigationMenuContent>
						<div brnNavigationMenuContentElement class="test-content">
							<div style="width: 500px; height: 180px">Learn panel</div>
						</div>
					</ng-template>
				</li>
			</ul>
			<div
				*brnNavigationMenuPortal
				brnNavigationMenuPopup
				class="test-popup"
				data-testid="popup-root"
				style="display: block"
			>
				<brn-navigation-menu-viewport />
			</div>
		</nav>
	`,
})
class ExitHost {
	public readonly keepPopup = signal(false);
	public readonly completions: boolean[] = [];

	public completed(open: boolean): void {
		this.completions.push(open);
	}
}

function positionerWidth(): string {
	const positioner = get('popup-root').closest<HTMLElement>('[data-brn-popover-positioner]') as HTMLElement;
	return positioner.style.getPropertyValue('--positioner-width');
}

function expanded(id: string): string | null {
	return get(id).getAttribute('aria-expanded');
}

function running(element: HTMLElement): Animation[] {
	return element.getAnimations().filter((animation) => animation.playState !== 'finished');
}

describe('BrnNavigationMenu exit paths', () => {
	let fixture: ComponentFixture<ExitHost>;
	let host: ExitHost;
	let sheet: HTMLStyleElement;

	beforeEach(async () => {
		sheet = document.head.appendChild(document.createElement('style'));
		sheet.textContent = scopedPopupAnimation;
		fixture = TestBed.createComponent(ExitHost);
		host = fixture.componentInstance;
		await settle(fixture);
	});

	afterEach(async () => {
		await userEvent.unhover(document.body);
		fixture.destroy();
		sheet.remove();
	});

	it('seeds the popup width from the exiting panel when reopening after hovering a top-level link [nav-110]', async () => {
		host.keepPopup.set(true);
		await settle(fixture);
		await userEvent.hover(get('product'));
		await vi.waitFor(() => {
			expect(expanded('product')).toBe('true');
			expect(get('popup-root').style.getPropertyValue('--popup-width')).toBe('auto');
		}, WAIT);
		const popup = get('popup-root');
		const widths: string[] = [];
		const observer = new MutationObserver(() => {
			const width = popup.style.getPropertyValue('--popup-width');
			if (widths.at(-1) !== width) widths.push(width);
		});
		observer.observe(popup, { attributes: true, attributeFilter: ['style'] });
		await userEvent.hover(get('top-level-link'));
		await vi.waitFor(() => {
			expect(expanded('product')).toBe('false');
		}, WAIT);
		expect(popup.hasAttribute('data-ending-style')).toBe(true);
		await userEvent.hover(get('learn'));
		await vi.waitFor(() => {
			expect(expanded('learn')).toBe('true');
			expect(positionerWidth()).toBe('500px');
		}, WAIT);
		await settle(fixture, 50);
		observer.disconnect();
		const exiting = widths.indexOf('675px');
		const reopening = widths.lastIndexOf('500px');
		expect(exiting).toBeGreaterThan(-1);
		expect(reopening).toBeGreaterThan(exiting);
		expect(widths.slice(exiting, reopening + 1).every((width) => width.endsWith('px'))).toBe(true);
	});

	it('closes on the short exit path after switching content [nav-111]', async () => {
		await userEvent.click(get('product'));
		await settle(fixture, 50);
		await userEvent.click(get('learn'));
		await settle(fixture, 50);
		expect(expanded('learn')).toBe('true');
		expect(expanded('product')).toBe('false');
		await vi.waitFor(() => {
			expect(running(get('popup-root'))).toHaveLength(0);
		}, WAIT);
		get('learn').focus();
		host.completions.length = 0;
		const closeStart = performance.now();
		get('learn').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
		await vi.waitFor(() => {
			expect(host.completions).toEqual([false]);
		}, WAIT);
		expect(performance.now() - closeStart).toBeLessThan(SHORT_EXIT_MS);
	});
});
