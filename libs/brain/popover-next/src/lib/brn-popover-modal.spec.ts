import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '../index';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [modal]="modal()">
			<button brnPopoverTrigger data-testid="trigger">Open</button>
			<div brnPopoverContent *brnPopoverPortal data-testid="content">
				<input data-testid="first" />
				<div brnPopover>
					<button brnPopoverTrigger data-testid="child-trigger">More</button>
					<div brnPopoverContent *brnPopoverPortal data-testid="child-content">
						<button data-testid="child-button">Inner</button>
					</div>
				</div>
				@if (closePart()) {
					<button brnPopoverClose data-testid="close">Close</button>
				}
			</div>
		</div>
		<button data-testid="outside" style="position: fixed; top: 0; right: 0">Outside</button>
	`,
})
class ModalHost {
	public readonly modal = signal<boolean | 'trap-focus'>(true);
	public readonly closePart = signal(true);
}

function get(id: string): HTMLElement {
	const element = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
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

async function press(fixture: ComponentFixture<unknown>, id: string): Promise<void> {
	const element = get(id);
	element.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' }));
	element.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
	await settle(fixture);
}

function reachable(id: string): boolean {
	const element = get(id);
	const box = element.getBoundingClientRect();
	const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
	return element.closest('[inert]') === null && hit !== null && element.contains(hit);
}

describe.each(brnChangeDetectionModes)('BrnPopover modal (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	async function open(setup: (host: ModalHost) => void = () => undefined): Promise<ComponentFixture<ModalHost>> {
		const fixture = TestBed.createComponent(ModalHost);
		setup(fixture.componentInstance);
		await settle(fixture);
		expect(reachable('outside')).toBe(true);
		await press(fixture, 'trigger');
		return fixture;
	}

	it('makes the rest of the page inert while open, and restores it on close [close-7-8]', async () => {
		const fixture = await open();
		expect(reachable('outside')).toBe(false);
		expect(reachable('first')).toBe(true);
		await press(fixture, 'close');
		expect(reachable('outside')).toBe(true);
	});

	it('leaves a nested popover usable', async () => {
		const fixture = await open();
		await press(fixture, 'child-trigger');
		expect(reachable('child-button')).toBe(true);
	});

	it('makes the page inert with trap-focus too [close-7-8]', async () => {
		await open((host) => host.modal.set('trap-focus'));
		expect(reachable('outside')).toBe(false);
	});

	it('leaves the page alone when modal has no Close part [close-9]', async () => {
		await open((host) => host.closePart.set(false));
		expect(get('content')).toBeTruthy();
		expect(reachable('outside')).toBe(true);
	});

	it('restores the page when the popover is destroyed while open', async () => {
		const fixture = await open();
		fixture.destroy();
		expect(document.querySelector('[inert]')).toBeNull();
	});
});
