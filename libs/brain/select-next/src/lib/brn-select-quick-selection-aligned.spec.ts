import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnSelectImports } from '../index';
import { accessible, get, settle } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="padding-top: 200px; min-height: 600px">
			<div brnSelect defaultValue="one" alignItemWithTrigger (valueChange)="changes.push($event)">
				<button brnSelectTrigger data-testid="trigger"><brn-select-value data-testid="value" /></button>
				<div brnSelectPopup *brnSelectPortal data-testid="popup">
					<div brnSelectItem value="one"><span brnSelectItemText>one</span></div>
					<div brnSelectItem value="two" data-testid="two"><span brnSelectItemText>two</span></div>
				</div>
			</div>
		</div>
	`,
})
class AlignedQuickHost {
	public readonly changes: unknown[] = [];
}

function value(): string {
	return (get('value').textContent ?? '').trim();
}

function mouse(type: string, target: Element): void {
	target.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, button: 0 }));
}

function pointer(type: string, target: Element): void {
	target.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerType: 'mouse', button: 0 }));
}

async function pressed(fixture: ComponentFixture<unknown>): Promise<void> {
	vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
	pointer('pointerdown', get('trigger'));
	mouse('mousedown', get('trigger'));
	await settle(fixture);
	await settle(fixture);
	expect(get('popup').closest('[data-brn-popover-positioner]')?.getAttribute('data-side')).toBe('none');
}

async function advance(fixture: ComponentFixture<unknown>, ms: number): Promise<void> {
	vi.advanceTimersByTime(ms);
	await settle(fixture);
}

describe('<Select.Item /> quick selection in a popup aligned with the trigger', () => {
	afterEach(() => {
		vi.useRealTimers();
	});

	it('should not select an unselected item within the selected delay when aligned with the trigger [sel-108]', async () => {
		const fixture = TestBed.createComponent(AlignedQuickHost);
		await settle(fixture);
		expect(value()).toBe('one');

		await pressed(fixture);
		expect(accessible('listbox')).not.toBeNull();

		await advance(fixture, 250);
		pointer('pointerup', get('two'));
		mouse('mouseup', get('two'));
		await settle(fixture);

		expect(value()).toBe('one');
		expect(fixture.componentInstance.changes).toEqual([]);
		expect(get('trigger').getAttribute('aria-expanded')).toBe('true');
	});

	it('selects the unselected item once the selected delay has passed', async () => {
		const fixture = TestBed.createComponent(AlignedQuickHost);
		await settle(fixture);

		await pressed(fixture);

		await advance(fixture, 450);
		pointer('pointerup', get('two'));
		mouse('mouseup', get('two'));
		await settle(fixture);

		expect(fixture.componentInstance.changes).toEqual(['two']);
	});
});
