import {
	ChangeDetectionStrategy,
	Component,
	type EnvironmentProviders,
	type Provider,
	provideZoneChangeDetection,
	provideZonelessChangeDetection,
} from '@angular/core';
import { type ComponentFixture, ComponentFixtureAutoDetect, TestBed } from '@angular/core/testing';
import { BrnMenuImports } from '@spartan-ng/brain/menu-next';
import { BrnPopoverImports } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';

const changeDetectionModes: [string, (Provider | EnvironmentProviders)[]][] = [
	['zone', [provideZoneChangeDetection(), { provide: ComponentFixtureAutoDetect, useValue: true }]],
	['zoneless', [provideZonelessChangeDetection()]],
];

@Component({
	imports: [BrnPopoverImports, BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<dialog open #shared>
			<div brnPopover>
				<button brnPopoverTrigger data-testid="popover-trigger">Toggle</button>
				<div brnPopoverContent *brnPopoverPortal="let ctx; container: shared" data-testid="popover-popup">
					<div brnMenu>
						<button brnMenuTrigger data-testid="menu-trigger">Open nested</button>
						<div brnMenuContent *brnMenuPortal="let ctx; container: shared" data-testid="menu-popup">
							<button brnMenuItem [closeOnClick]="false" data-testid="item">Item</button>
						</div>
					</div>
				</div>
			</div>
		</dialog>
	`,
})
class SharedContainerHost {}

function find(id: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

function get(id: string): HTMLElement {
	const element = find(id);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

describe.each(changeDetectionModes)(
	'a menu inside a popover, both moved into one shared container (%s)',
	(_mode, providers) => {
		let fixture: ComponentFixture<SharedContainerHost>;

		beforeEach(async () => {
			TestBed.configureTestingModule({ providers });
			fixture = TestBed.createComponent(SharedContainerHost);
			await settle(fixture);
		});

		afterEach(() => {
			fixture.destroy();
		});

		it('moves both popups into the container', async () => {
			await userEvent.click(get('popover-trigger'));
			await settle(fixture);
			await userEvent.click(get('menu-trigger'));
			await settle(fixture);
			const shared = document.querySelector('dialog');
			expect(get('popover-popup').parentElement?.parentElement).toBe(shared);
			expect(get('menu-popup').parentElement?.parentElement).toBe(shared);
		});

		it('keeps the popover open when a nested menu opens via Enter [root-14]', async () => {
			get('popover-trigger').focus();
			await userEvent.keyboard('{Enter}');
			await settle(fixture);
			expect(find('popover-popup')).not.toBeNull();
			get('menu-trigger').focus();
			await userEvent.keyboard('{Enter}');
			await settle(fixture);
			expect(find('menu-popup')).not.toBeNull();
			expect(find('popover-popup')).not.toBeNull();
		});

		it('keeps the popover open when a nested menu opens via pointer [root-15]', async () => {
			await userEvent.click(get('popover-trigger'));
			await settle(fixture);
			await userEvent.click(get('menu-trigger'));
			await settle(fixture);
			expect(find('menu-popup')).not.toBeNull();
			await userEvent.click(get('item'));
			await settle(fixture);
			expect(find('popover-popup')).not.toBeNull();
		});
	},
);
