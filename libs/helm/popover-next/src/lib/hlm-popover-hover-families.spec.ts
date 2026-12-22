import {
	ChangeDetectionStrategy,
	Component,
	type EnvironmentProviders,
	type Provider,
	provideZoneChangeDetection,
	provideZonelessChangeDetection,
	signal,
} from '@angular/core';
import { type ComponentFixture, ComponentFixtureAutoDetect, TestBed } from '@angular/core/testing';
import { BrnHoverCardImports } from '@spartan-ng/brain/hover-card-next';
import { BrnPopoverImports } from '@spartan-ng/brain/popover-next';
import { BrnTooltipImports } from '@spartan-ng/brain/tooltip-next';
import { userEvent } from 'vitest/browser';

const changeDetectionModes: [string, (Provider | EnvironmentProviders)[]][] = [
	['zone', [provideZoneChangeDetection(), { provide: ComponentFixtureAutoDetect, useValue: true }]],
	['zoneless', [provideZonelessChangeDetection()]],
];

@Component({
	imports: [BrnPopoverImports, BrnTooltipImports, BrnHoverCardImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [modal]="false">
			<button brnPopoverTrigger [openOnHover]="hover()" [delay]="0" [closeDelay]="0" data-testid="trigger">
				Popover
			</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="popover">
				<button data-testid="inside">Inside</button>
				<span brnTooltip>
					<button brnTooltipTrigger [delay]="0" data-testid="tooltip-trigger">Tooltip</button>
					<span brnTooltipPopup *brnTooltipPortal data-testid="tooltip">Hint</span>
				</span>
				<div brnHoverCard>
					<a href="#" brnHoverCardTrigger [delay]="0" data-testid="card-trigger">Card</a>
					<div brnHoverCardPopup *brnHoverCardPortal data-testid="card">Card content</div>
				</div>
			</div>
		</div>
	`,
})
class FamiliesHost {
	public readonly hover = signal(true);
}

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

async function until(fixture: ComponentFixture<unknown>, done: () => boolean): Promise<void> {
	for (let attempt = 0; attempt < 40 && !done(); attempt++) {
		await new Promise((resolve) => setTimeout(resolve, 25));
		await settle(fixture);
	}
	expect(done()).toBe(true);
}

function enter(target: Element): void {
	target.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
	target.dispatchEvent(new PointerEvent('pointermove', { pointerType: 'mouse', bubbles: true }));
}

const longerThanAnyClose = () => new Promise<void>((resolve) => setTimeout(resolve, 300));

describe.each(changeDetectionModes)('BrnPopover with hover popups of other families (%s)', (_mode, providers) => {
	let fixture: ComponentFixture<FamiliesHost>;

	beforeEach(async () => {
		await userEvent.unhover(document.body);
		TestBed.configureTestingModule({ providers });
		fixture = TestBed.createComponent(FamiliesHost);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	async function openByHover(): Promise<void> {
		await userEvent.hover(get('trigger'));
		await until(fixture, () => find('popover') !== null);
	}

	it('currently closes the popover along with a hover-opened preview card inside it on Escape from the popover [root-104]', async () => {
		fixture.componentInstance.hover.set(false);
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await until(fixture, () => find('popover') !== null);
		get('inside').focus();
		enter(get('card-trigger'));
		await until(fixture, () => find('card') !== null);
		expect(document.activeElement).toBe(get('inside'));

		await userEvent.keyboard('{Escape}');
		await until(fixture, () => find('card') === null);
		expect(find('popover')).not.toBeNull();

		await userEvent.keyboard('{Escape}');
		await until(fixture, () => find('popover') === null);
	});

	it('currently closes a hover-opened popover when the pointer leaves it for a tooltip popup opened inside it [root-103]', async () => {
		await openByHover();
		await userEvent.hover(get('tooltip-trigger'));
		await until(fixture, () => find('tooltip') !== null);

		await userEvent.hover(get('tooltip'));
		await longerThanAnyClose();
		await settle(fixture);

		expect(find('popover')).not.toBeNull();
		expect(find('tooltip')).not.toBeNull();
	});
});
