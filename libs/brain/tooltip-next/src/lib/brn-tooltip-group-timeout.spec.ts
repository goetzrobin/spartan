import { ChangeDetectionStrategy, Component, Directive, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { BrnTooltipImports, provideBrnTooltipConfig } from '../index';

@Directive({ selector: '[brnTestGroup]', providers: [provideBrnTooltipConfig({ delay: 100, timeout: 400 })] })
class Group {}

@Component({
	imports: [BrnTooltipImports, Group],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTestGroup style="margin: 150px; display: flex; gap: 32px">
			@for (name of names(); track name) {
				<span brnTooltip (openChangeDetails)="changes.push($event)">
					<button brnTooltipTrigger [attr.data-testid]="name">{{ name }}</button>
					<span brnTooltipPopup *brnTooltipPortal [attr.data-testid]="'popup-' + name">Content {{ name }}</span>
				</span>
			}
		</div>
		<button data-testid="after">After</button>
	`,
})
class GroupedTooltips {
	public readonly names = signal(['One', 'Two']);
	public readonly changes: BrnPopoverChangeDetails[] = [];
}

@Component({
	imports: [BrnTooltipImports, Group],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTestGroup style="margin: 150px; display: flex; gap: 32px">
			<span brnTooltip>
				@if (showFirst()) {
					<button brnTooltipTrigger data-testid="One">One</button>
				}
				<span brnTooltipPopup *brnTooltipPortal data-testid="popup-One">Content One</span>
			</span>
			<span brnTooltip>
				<button brnTooltipTrigger data-testid="Two">Two</button>
				<span brnTooltipPopup *brnTooltipPortal data-testid="popup-Two">Content Two</span>
			</span>
		</div>
	`,
})
class RemovableTrigger {
	public readonly showFirst = signal(true);
}

function find(id: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

function get(id: string): HTMLElement {
	const element = find(id);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

async function settle(fixture: ComponentFixture<unknown>, ms = 0): Promise<void> {
	if (ms > 0) await wait(ms);
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

function hover(id: string): void {
	get(id).dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
	get(id).dispatchEvent(new MouseEvent('mousemove', { bubbles: true }));
}

function unhover(id: string): void {
	get(id).dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse', relatedTarget: get('after') }));
	document.dispatchEvent(new PointerEvent('pointermove', { clientX: 0, clientY: 2000, bubbles: true }));
}

describe('BrnTooltip group timeout', () => {
	let fixture: ComponentFixture<GroupedTooltips>;
	let host: GroupedTooltips;

	beforeEach(async () => {
		fixture = TestBed.createComponent(GroupedTooltips);
		host = fixture.componentInstance;
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('closes on a pointerdown on the trigger, before its click [tt-199]', async () => {
		hover('One');
		await settle(fixture, 150);
		expect(find('popup-One')).not.toBeNull();

		get('One').dispatchEvent(
			new PointerEvent('pointerdown', { pointerType: 'mouse', bubbles: true, cancelable: true }),
		);
		await settle(fixture);

		expect(find('popup-One')).toBeNull();
		expect(host.changes.at(-1)?.reason).toBe('trigger-press');
	});

	it('keeps the group active when a closed tooltip unmounts [tt-205]', async () => {
		host.names.set(['One', 'Two', 'Three']);
		await settle(fixture);
		hover('One');
		await settle(fixture, 150);
		expect(find('popup-One')).not.toBeNull();

		host.names.set(['One', 'Three']);
		await settle(fixture);
		unhover('One');
		hover('Three');
		await settle(fixture);

		expect(find('popup-Three')).not.toBeNull();
		expect(find('popup-One')).toBeNull();
	});

	it.each([
		{ name: 'opens immediately', elapsed: 250, instant: true },
		{ name: 'waits for the delay', elapsed: 550, instant: false },
	])('$name $elapsed ms after the last closed tooltip unmounts [tt-202]', async ({ elapsed, instant }) => {
		hover('One');
		await settle(fixture, 150);
		expect(find('popup-One')).not.toBeNull();
		unhover('One');
		await settle(fixture);
		expect(find('popup-One')).toBeNull();

		host.names.set(['Two']);
		await settle(fixture, elapsed);
		hover('Two');
		await settle(fixture);
		expect(find('popup-Two') !== null).toBe(instant);

		await settle(fixture, 150);
		expect(find('popup-Two')).not.toBeNull();
	});

	it('marks a tooltip opened from an adjacent one as instant until the group resets [tt-206]', async () => {
		hover('One');
		await settle(fixture, 150);
		expect(get('popup-One').hasAttribute('data-instant')).toBe(false);

		unhover('One');
		hover('Two');
		await settle(fixture);
		expect(get('popup-Two').getAttribute('data-instant')).toBe('delay');

		unhover('Two');
		await settle(fixture, 550);
		hover('Two');
		await settle(fixture, 150);
		expect(get('popup-Two').hasAttribute('data-instant')).toBe(false);
	});
});

describe('BrnTooltip group timeout, when the active trigger goes', () => {
	it('waits for the opening delay when the active trigger unmounts [tt-208]', async () => {
		const fixture = TestBed.createComponent(RemovableTrigger);
		await settle(fixture);
		hover('One');
		await settle(fixture, 150);
		expect(get('One').hasAttribute('data-popup-open')).toBe(true);

		fixture.componentInstance.showFirst.set(false);
		await settle(fixture);
		expect(find('One')).toBeNull();
		hover('Two');
		await settle(fixture, 40);
		expect(get('Two').hasAttribute('data-popup-open')).toBe(false);
		await settle(fixture, 120);
		expect(get('Two').hasAttribute('data-popup-open')).toBe(true);
		fixture.destroy();
	});
});
