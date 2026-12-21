import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { BrnSelectImports } from '../index';
import { find, get, settle, until } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect [open]="open()" (openChangeDetails)="changed($event)">
			<button brnSelectTrigger data-testid="trigger"><brn-select-value /></button>
			<div brnSelectPopup *brnSelectPortal data-testid="popup">
				<div brnSelectItem value="item">Item</div>
			</div>
		</div>
	`,
})
class TapHost {
	public readonly open = signal<boolean | undefined>(undefined);
	public readonly changes: BrnPopoverChangeDetails[] = [];

	protected changed(details: BrnPopoverChangeDetails): void {
		this.changes.push(details);
	}
}

type Fixture = ComponentFixture<TapHost>;

function fire(target: Element, type: string, init: PointerEventInit = {}): void {
	const options = { bubbles: true, cancelable: true, composed: true, ...init };
	target.dispatchEvent(type.startsWith('pointer') ? new PointerEvent(type, options) : new MouseEvent(type, options));
}

function tapWithTouch(target: HTMLElement): void {
	fire(target, 'pointerdown', { pointerType: 'touch' });
	target.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, cancelable: true }));
	fire(target, 'pointerup', { pointerType: 'touch' });
	target.dispatchEvent(new TouchEvent('touchend', { bubbles: true, cancelable: true }));
	fire(target, 'mousedown');
	fire(target, 'mouseup');
	fire(target, 'click', { detail: 1 });
}

function visible(): boolean {
	return find('popup')?.checkVisibility() ?? false;
}

async function render(): Promise<Fixture> {
	const fixture = TestBed.createComponent(TapHost);
	await settle(fixture);
	return fixture;
}

describe('popupConformanceTests: select touch and animations', () => {
	it('opens on a tap on the trigger [sel-570]', async () => {
		const fixture = await render();

		tapWithTouch(get('trigger'));

		await until(fixture, () => {
			expect(visible()).toBe(true);
		});
		const last = fixture.componentInstance.changes.at(-1);
		expect([last?.open, last?.reason]).toEqual([true, 'trigger-press']);
	});

	it('closes on another tap on the trigger [sel-571]', async () => {
		const fixture = await render();
		tapWithTouch(get('trigger'));
		await until(fixture, () => {
			expect(visible()).toBe(true);
		});
		await settle(fixture);

		tapWithTouch(get('trigger'));

		await until(fixture, () => {
			expect(visible()).toBe(false);
		});
	});

	it('covers the page with a backdrop when a tap opens it [sel-572]', async () => {
		const fixture = await render();

		tapWithTouch(get('trigger'));
		await until(fixture, () => {
			expect(visible()).toBe(true);
		});
		await settle(fixture);

		const backdrops = Array.from(
			document.querySelectorAll<HTMLElement>('[role="presentation"][data-brn-popover-backdrop]'),
		);
		expect(backdrops.some((element) => getComputedStyle(element).position === 'fixed')).toBe(true);
	});

	it('removes the popup when there is no exit animation defined [sel-457]', async () => {
		const fixture = await render();
		fixture.componentInstance.open.set(true);
		await until(fixture, () => {
			expect(find('popup')).not.toBe(null);
		});

		fixture.componentInstance.open.set(false);

		await until(fixture, () => {
			expect(visible()).toBe(false);
		});
	});
});
