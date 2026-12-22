import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnSelectImports } from '../index';
import { accessible, get, settle, until } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect>
			<button brnSelectTrigger data-testid="trigger">
				<brn-select-value data-testid="value" placeholder="Select font" />
			</button>
			<div brnSelectPopup *brnSelectPortal>
				<div brnSelectItem value="one" data-testid="one" [disabled]="disabled()" (click)="clicked()">one</div>
				<div brnSelectItem value="two">two</div>
			</div>
		</div>
	`,
})
class DragHost {
	public readonly disabled = signal(false);
	public readonly clicked = vi.fn();
}

type Fixture = ComponentFixture<DragHost>;

function pointer(type: string, init: PointerEventInit = {}): void {
	const bubbles = type !== 'pointerenter';
	get('one').dispatchEvent(new PointerEvent(type, { bubbles, cancelable: true, pointerType: 'mouse', ...init }));
}

function mouse(type: string, target: Element): void {
	target.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, button: 0 }));
}

async function dragToTheFirstItem(disabled: boolean): Promise<Fixture> {
	const fixture = TestBed.createComponent(DragHost);
	fixture.componentInstance.disabled.set(disabled);
	await settle(fixture);
	vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
	mouse('mousedown', get('trigger'));
	await settle(fixture);
	expect(accessible('listbox')).not.toBeNull();
	pointer('pointerenter');
	for (let moves = 0; moves < 4; moves += 1) pointer('pointermove', { buttons: 1, movementY: 2 });
	vi.advanceTimersByTime(100);
	await settle(fixture);
	mouse('mouseup', get('one'));
	await settle(fixture);
	vi.useRealTimers();
	return fixture;
}

describe('<Select.Item /> the click of a drag to select', () => {
	afterEach(() => {
		vi.useRealTimers();
	});

	it('should call onClick when selecting via drag-to-select (mousedown on trigger, mouseup on item) [sel-109]', async () => {
		const fixture = await dragToTheFirstItem(false);

		await until(fixture, () => expect((get('value').textContent ?? '').trim()).toBe('one'));
		expect(fixture.componentInstance.clicked).toHaveBeenCalledOnce();
	});

	it('does not fire click handlers on a disabled item during drag-to-select [sel-110]', async () => {
		const fixture = await dragToTheFirstItem(true);

		expect(fixture.componentInstance.clicked).not.toHaveBeenCalled();
	});
});
