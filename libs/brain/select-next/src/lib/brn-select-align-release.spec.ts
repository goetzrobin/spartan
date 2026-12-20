import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnSelectImports } from '../index';
import { get, settle, until } from './brn-select-testing.test';

function positioner(): HTMLElement {
	const element = get('popup').closest<HTMLElement>('[data-brn-popover-positioner]');
	if (element === null) throw new Error('Select align release spec: the popup has no positioner.');
	return element;
}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="margin-left: 100px; min-height: 600px" [style.padding-top]="top()">
			<div brnSelect defaultValue="b">
				<button brnSelectTrigger data-testid="trigger" style="width: 160px">
					<brn-select-value data-testid="value" />
				</button>
				<div brnSelectPopup *brnSelectPortal data-testid="popup" style="width: 180px">
					<div brnSelectItem value="a"><span brnSelectItemText>a</span></div>
					<div brnSelectItem value="b"><span brnSelectItemText data-testid="text-b">b</span></div>
				</div>
			</div>
		</div>
	`,
})
class ReleaseHost {
	public readonly top = signal('196px');
}

function press(pointerType: 'mouse' | 'touch'): void {
	const trigger = get('trigger');
	trigger.dispatchEvent(new PointerEvent('pointerdown', { pointerType, bubbles: true, button: 0 }));
	trigger.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }));
}

async function anchoredBelowTheTrigger(fixture: ComponentFixture<unknown>): Promise<void> {
	await until(fixture, () => {
		expect(positioner().getAttribute('data-side')).toBe('bottom');
		expect(positioner().style.transform).toContain('translate(');
	});
	expect(get('popup').getAttribute('data-side')).toBe('bottom');
	expect(get('popup').style.height).toBe('');
	expect(positioner().getBoundingClientRect().top).toBeGreaterThanOrEqual(
		get('trigger').getBoundingClientRect().bottom,
	);
}

describe('<Select.Positioner /> giving the placement back to the popover', () => {
	it('aligns a popup opened by mouse with room around the trigger, and writes no transform', async () => {
		const fixture = TestBed.createComponent(ReleaseHost);
		await settle(fixture);
		press('mouse');
		await until(fixture, () => {
			expect(positioner().getAttribute('data-side')).toBe('none');
		});
		expect(positioner().style.transform).toBe('');
		expect(get('popup').style.height).toBe('100%');
	});

	it('anchors a popup opened by touch below the trigger, which never aligns', async () => {
		const fixture = TestBed.createComponent(ReleaseHost);
		await settle(fixture);
		press('touch');
		await anchoredBelowTheTrigger(fixture);
	});

	it('anchors the popup below a trigger too close to the top edge, where the aligned frame is refused', async () => {
		const fixture = TestBed.createComponent(ReleaseHost);
		fixture.componentInstance.top.set('4px');
		await settle(fixture);
		press('mouse');
		await anchoredBelowTheTrigger(fixture);
	});

	it('asks for the placement again on the next open after a refused frame', async () => {
		const fixture = TestBed.createComponent(ReleaseHost);
		fixture.componentInstance.top.set('4px');
		await settle(fixture);
		press('mouse');
		await anchoredBelowTheTrigger(fixture);

		press('mouse');
		await until(fixture, () => {
			expect(get('trigger').getAttribute('aria-expanded')).toBe('false');
		});
		fixture.componentInstance.top.set('196px');
		await settle(fixture, 50);
		press('mouse');
		await until(fixture, () => {
			expect(positioner().getAttribute('data-side')).toBe('none');
		});
		expect(positioner().style.transform).toBe('');
	});
});
