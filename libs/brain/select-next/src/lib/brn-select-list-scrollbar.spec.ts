import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnSelectImports } from '../index';
import { get, settle, until } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="padding-top: 200px; min-height: 600px">
			<div brnSelect defaultValue="a" [alignItemWithTrigger]="false">
				<button brnSelectTrigger data-testid="trigger"><brn-select-value /></button>
				<div brnSelectPopup *brnSelectPortal data-testid="popup">
					@if (arrows()) {
						<div brnSelectScrollUpArrow></div>
					}
					<div brnSelectList data-testid="list" style="max-height: 60px; overflow-y: auto">
						@for (option of options; track option) {
							<div brnSelectItem [value]="option">
								<span brnSelectItemText>{{ option }}</span>
							</div>
						}
					</div>
					@if (arrows()) {
						<div brnSelectScrollDownArrow></div>
					}
				</div>
			</div>
		</div>
	`,
})
class ListScrollbarHost {
	public readonly arrows = signal(true);
	public readonly options = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
}

function press(pointerType: 'mouse' | 'touch'): void {
	const trigger = get('trigger');
	trigger.dispatchEvent(new PointerEvent('pointerdown', { pointerType, bubbles: true, button: 0 }));
	trigger.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }));
}

async function opened(
	pointerType: 'mouse' | 'touch',
	setup: (host: ListScrollbarHost) => void = () => undefined,
): Promise<ComponentFixture<ListScrollbarHost>> {
	const fixture = TestBed.createComponent(ListScrollbarHost);
	setup(fixture.componentInstance);
	await settle(fixture);
	press(pointerType);
	await until(fixture, () => {
		expect(get('trigger').getAttribute('aria-expanded')).toBe('true');
		expect(get('list').isConnected).toBe(true);
	});
	await settle(fixture);
	return fixture;
}

describe('<Select.List /> scrollbar next to the scroll arrows', () => {
	it('hides its scrollbar while scroll arrows are mounted', async () => {
		await opened('mouse');
		expect(get('list').style.getPropertyValue('scrollbar-width')).toBe('none');
	});

	it('keeps its scrollbar when the popup has no scroll arrows', async () => {
		await opened('mouse', (host) => host.arrows.set(false));
		expect(get('list').style.getPropertyValue('scrollbar-width')).toBe('');
	});

	it('keeps its scrollbar in a popup opened by touch, where the arrows never show', async () => {
		await opened('touch');
		expect(get('list').style.getPropertyValue('scrollbar-width')).toBe('');
	});

	it('shows its scrollbar again once the scroll arrows are removed', async () => {
		const fixture = await opened('mouse');
		fixture.componentInstance.arrows.set(false);
		await until(fixture, () => {
			expect(get('list').style.getPropertyValue('scrollbar-width')).toBe('');
		});
	});
});
