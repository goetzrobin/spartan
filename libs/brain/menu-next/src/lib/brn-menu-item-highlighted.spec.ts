import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports, type BrnMenuHighlightDetails } from '../index';
import { focused, get, settle, until } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [modal]="false" (itemHighlighted)="details.push($event)">
			<button brnMenuTrigger data-testid="trigger">Toggle</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu" style="min-width: 120px">
				<div brnMenuItem data-testid="one">One</div>
				<div brnMenuItem data-testid="two">Two</div>
				<ng-container brnSubmenu>
					<div brnSubmenuTrigger data-testid="three">Three</div>
					<div brnMenuPopup *brnMenuPortal data-testid="submenu" style="min-width: 120px">
						<div brnMenuItem>Nested</div>
					</div>
				</ng-container>
			</div>
		</div>
	`,
})
class HighlightHost {
	public readonly details: BrnMenuHighlightDetails[] = [];
}

function moveOver(target: HTMLElement): PointerEvent {
	const box = target.getBoundingClientRect();
	const event = new PointerEvent('pointermove', {
		bubbles: true,
		pointerType: 'mouse',
		clientX: box.left + box.width / 2,
		clientY: box.top + box.height / 2,
		movementX: 1,
	});
	target.dispatchEvent(event);
	return event;
}

describe('BrnMenu itemHighlighted', () => {
	let fixture: ComponentFixture<HighlightHost>;
	const last = (): BrnMenuHighlightDetails | undefined => fixture.componentInstance.details.at(-1);

	beforeEach(async () => {
		fixture = TestBed.createComponent(HighlightHost);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	async function openWithKeyboard(): Promise<void> {
		get('trigger').focus();
		await userEvent.keyboard('{Enter}');
		await until(fixture, () => {
			expect(focused()).toBe('one');
		});
	}

	async function openWithClick(): Promise<void> {
		get('trigger').click();
		await until(fixture, () => {
			expect(get('menu')).not.toBeNull();
		});
	}

	it('passes the keydown event for keyboard highlights [menu-100]', async () => {
		await openWithKeyboard();
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			expect(focused()).toBe('two');
		});

		expect(last()?.item).toBe(get('two'));
		expect(last()?.reason).toBe('keyboard');
		expect(last()?.event).toBeInstanceOf(KeyboardEvent);
		expect((last()?.event as KeyboardEvent).key).toBe('ArrowDown');
	});

	it('passes the keydown event for typeahead highlights [menu-101]', async () => {
		await openWithKeyboard();
		await userEvent.keyboard('t');
		await until(fixture, () => {
			expect(focused()).toBe('two');
		});

		expect(last()?.reason).toBe('keyboard');
		expect(last()?.event).toBeInstanceOf(KeyboardEvent);
		expect((last()?.event as KeyboardEvent).key).toBe('t');
		expect(last()?.label).toBe('Two');
	});

	it('passes the pointer events for pointer highlights [menu-102]', async () => {
		await openWithClick();
		moveOver(get('two'));
		await until(fixture, () => {
			expect(last()?.item).toBe(get('two'));
		});
		expect(last()?.reason).toBe('pointer');
		expect(last()?.event).toBeInstanceOf(FocusEvent);
		expect(last()?.event?.target).toBe(get('two'));

		const leave = new PointerEvent('pointerleave', { pointerType: 'mouse', relatedTarget: document.body });
		get('two').dispatchEvent(leave);
		await until(fixture, () => {
			expect(last()?.item).toBeNull();
		});
		expect(last()?.reason).toBe('pointer');
		expect(last()?.event).toBe(leave);
	});

	it('passes the pointer event when a submenu trigger is hovered [menu-103]', async () => {
		await openWithClick();
		moveOver(get('three'));
		await until(fixture, () => {
			expect(last()?.item).toBe(get('three'));
		});
		expect(last()?.reason).toBe('pointer');
		expect(last()?.event).toBeInstanceOf(FocusEvent);
		expect(last()?.event?.target).toBe(get('three'));
	});
});
