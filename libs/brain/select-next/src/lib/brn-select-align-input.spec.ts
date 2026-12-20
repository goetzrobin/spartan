import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnSelectImports } from '../index';
import { get, settle, until } from './brn-select-testing.test';

function positioner(): HTMLElement {
	const element = get('popup').closest<HTMLElement>('[data-brn-popover-positioner]');
	if (element === null) throw new Error('Select align input spec: the popup has no positioner.');
	return element;
}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="margin-left: 100px; min-height: 600px; padding-top: 196px">
			<div brnSelect [open]="open()" [alignItemWithTrigger]="align()" defaultValue="b">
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
class AlignInputHost {
	public readonly open = signal(true);
	public readonly align = signal(true);
}

async function sided(fixture: ComponentFixture<unknown>, side: string): Promise<void> {
	await until(fixture, () => {
		expect(positioner().getAttribute('data-side')).toBe(side);
	});
}

async function reopened(fixture: ComponentFixture<AlignInputHost>): Promise<void> {
	fixture.componentInstance.open.set(false);
	await until(fixture, () => {
		expect(get('trigger').getAttribute('aria-expanded')).toBe('false');
	});
	await settle(fixture, 50);
	fixture.componentInstance.open.set(true);
	await until(fixture, () => {
		expect(get('trigger').getAttribute('aria-expanded')).toBe('true');
	});
}

describe('<Select.Positioner /> alignItemWithTrigger changed while the popup is mounted', () => {
	it('keeps an aligned popup aligned when alignItemWithTrigger turns off, and anchors the next open', async () => {
		const fixture = TestBed.createComponent(AlignInputHost);
		await settle(fixture);
		await sided(fixture, 'none');
		const top = positioner().getBoundingClientRect().top;

		fixture.componentInstance.align.set(false);
		await settle(fixture, 50);

		expect(positioner().getAttribute('data-side')).toBe('none');
		expect(positioner().getBoundingClientRect().top).toBe(top);
		expect(get('popup').style.height).toBe('100%');

		await reopened(fixture);
		await sided(fixture, 'bottom');
		expect(get('popup').style.height).toBe('');
		expect(positioner().getBoundingClientRect().top).toBeGreaterThanOrEqual(
			get('trigger').getBoundingClientRect().bottom,
		);
	});

	it('keeps an anchored popup anchored when alignItemWithTrigger turns on, and aligns the next open', async () => {
		const fixture = TestBed.createComponent(AlignInputHost);
		fixture.componentInstance.align.set(false);
		await settle(fixture);
		await sided(fixture, 'bottom');

		fixture.componentInstance.align.set(true);
		await settle(fixture, 50);

		expect(positioner().getAttribute('data-side')).toBe('bottom');
		expect(positioner().style.transform).toContain('translate(');

		await reopened(fixture);
		await sided(fixture, 'none');
		await until(fixture, () => {
			const [value, text] = [get('value'), get('text-b')].map((element) => element.getBoundingClientRect());
			expect(Math.abs((value?.top ?? 0) - (text?.top ?? 0))).toBeLessThan(2);
		});
	});
});
