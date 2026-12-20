import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnSelectImports } from '../index';
import { get, settle, until } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="margin-left: 100px; min-height: 600px; padding-top: 196px">
			<div brnSelect keepMounted defaultValue="b">
				<button brnSelectTrigger data-testid="trigger" style="width: 160px">
					<brn-select-value data-testid="value" />
				</button>
				<div brnSelectPopup *brnSelectPortal data-testid="popup" style="width: 180px">
					<div brnSelectScrollUpArrow keepMounted data-testid="up"></div>
					<div brnSelectList data-testid="list">
						<div brnSelectItem value="a"><span brnSelectItemText>a</span></div>
						<div brnSelectItem value="b"><span brnSelectItemText>b</span></div>
					</div>
					<div brnSelectScrollDownArrow keepMounted data-testid="down"></div>
				</div>
			</div>
		</div>
	`,
})
class KeptHost {}

function press(): void {
	const trigger = get('trigger');
	trigger.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'mouse', bubbles: true, button: 0 }));
	trigger.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }));
}

function positioner(): HTMLElement {
	const element = get('popup').closest<HTMLElement>('[data-brn-popover-positioner]');
	if (element === null) throw new Error('Select align kept spec: the popup has no positioner.');
	return element;
}

function expectNotAligned(): void {
	expect(get('popup').style.height).toBe('');
	expect(get('list').style.maxHeight).toBe('');
	expect(get('up').getAttribute('data-side')).not.toBe('none');
	expect(get('down').getAttribute('data-side')).not.toBe('none');
}

async function render(): Promise<ComponentFixture<KeptHost>> {
	const fixture = TestBed.createComponent(KeptHost);
	await settle(fixture);
	return fixture;
}

describe('<Select.Popup /> kept mounted while closed', () => {
	it('is not aligned before its first open, though that open will align it', async () => {
		await render();
		expect(get('trigger').getAttribute('aria-expanded')).toBe('false');
		expectNotAligned();
	});

	it('is aligned while open, and not aligned again once it has closed and stays mounted', async () => {
		const fixture = await render();
		press();
		await until(fixture, () => {
			expect(positioner().getAttribute('data-side')).toBe('none');
		});
		expect(get('popup').style.height).toBe('100%');
		expect(get('list').style.maxHeight).toBe('100%');
		expect(get('up').getAttribute('data-side')).toBe('none');
		expect(get('down').getAttribute('data-side')).toBe('none');

		get('popup').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
		await until(fixture, () => {
			expect(get('trigger').getAttribute('aria-expanded')).toBe('false');
			expect(get('popup').hasAttribute('data-ending-style')).toBe(false);
			expectNotAligned();
		});
		expect(get('popup').isConnected).toBe(true);
	});
});
