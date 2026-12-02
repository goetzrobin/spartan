import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '../index';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="outside">Outside</button>
		<div brnPopover [modal]="modal()">
			<button brnPopoverTrigger data-testid="trigger">Open</button>
			<div brnPopoverContent *brnPopoverPortal data-testid="content">
				@if (showChild()) {
					<button data-testid="child" (pointerdown)="showChild.set(false)">Child</button>
				}
				<button data-testid="hideable" [style.display]="hidden() ? 'none' : null">Hide me</button>
			</div>
		</div>
	`,
})
class KeeperHost {
	public readonly modal = signal<boolean | 'trap-focus'>(false);
	public readonly showChild = signal(true);
	public readonly hidden = signal(false);
}

function get(id: string): HTMLElement {
	const element = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

const focused = () => document.activeElement?.getAttribute('data-testid') ?? document.activeElement?.tagName ?? '';
const expanded = () => get('trigger').getAttribute('aria-expanded') === 'true';

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

async function press(fixture: ComponentFixture<unknown>, id: string): Promise<void> {
	const element = get(id);
	element.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' }));
	element.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
	await settle(fixture);
}

describe.each(brnChangeDetectionModes)('BrnPopover focus keeper (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	async function open(setup: (host: KeeperHost) => void = () => undefined): Promise<ComponentFixture<KeeperHost>> {
		const fixture = TestBed.createComponent(KeeperHost);
		setup(fixture.componentInstance);
		await settle(fixture);
		await press(fixture, 'trigger');
		expect(expanded()).toBe(true);
		return fixture;
	}

	it('focuses the popup when the focused element becomes display: none [popup-6]', async () => {
		const fixture = await open();
		get('hideable').focus();
		fixture.componentInstance.hidden.set(true);
		await settle(fixture);
		expect(focused()).toBe('content');
		expect(expanded()).toBe(true);
	});

	it('moves focus to the popup when a focused child is removed, and outside press still closes [root-46]', async () => {
		const fixture = await open((host) => host.modal.set('trap-focus'));
		get('child').focus();
		await press(fixture, 'child');
		expect(get('content').querySelector('[data-testid="child"]')).toBeNull();
		expect(focused()).toBe('content');
		expect(expanded()).toBe(true);
		await press(fixture, 'outside');
		expect(expanded()).toBe(false);
	});

	it('leaves focus alone when an element that did not hold focus disappears', async () => {
		const fixture = await open();
		get('trigger').focus();
		get('trigger').blur();
		fixture.componentInstance.hidden.set(true);
		await settle(fixture);
		expect(expanded()).toBe(true);
		expect(focused()).toBe('BODY');
	});
});
