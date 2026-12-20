import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports } from '../index';
import { accessible, get, settle, until, wait } from './brn-select-testing.test';

interface Option {
	readonly value: string;
	readonly label: string;
	readonly disabled: boolean;
}

function option(value: string, label = value, disabled = false): Option {
	return { value, label, disabled };
}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnSelect
			[defaultValue]="initial()"
			[multiple]="multiple()"
			[highlightItemOnHover]="highlightItemOnHover()"
			(valueChange)="changes.push($event)"
		>
			<button brnSelectTrigger data-testid="trigger">
				<brn-select-value data-testid="value" placeholder="Select font" />
			</button>
			<div brnSelectPopup *brnSelectPortal>
				@for (item of options(); track item.value) {
					<div brnSelectItem [value]="item.value" [disabled]="item.disabled" (click)="clicks.push(item.value)">
						{{ item.label }}
					</div>
				}
			</div>
		</div>
	`,
})
class QuickHost {
	public readonly initial = signal<string | null>(null);
	public readonly highlightItemOnHover = signal(true);
	public readonly multiple = signal(false);
	public readonly options = signal<readonly Option[]>([option('one'), option('two')]);
	public readonly changes: unknown[] = [];
	public readonly clicks: string[] = [];
}

type Fixture = ComponentFixture<QuickHost>;

async function render(setup: (host: QuickHost) => void = () => undefined): Promise<Fixture> {
	const fixture = TestBed.createComponent(QuickHost);
	setup(fixture.componentInstance);
	await settle(fixture);
	return fixture;
}

function item(name: string): HTMLElement {
	const found = Array.from(document.querySelectorAll<HTMLElement>('[role="option"]')).find(
		(candidate) => (candidate.textContent ?? '').trim() === name,
	);
	if (found === undefined) throw new Error(`Select quick selection spec: no option named "${name}".`);
	return found;
}

function value(): string {
	return (get('value').textContent ?? '').trim();
}

function mouse(type: string, target: Element, detail = 0): void {
	target.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, button: 0, detail }));
}

function pointer(type: string, target: Element, pointerType: string, init: PointerEventInit = {}): void {
	target.dispatchEvent(
		new PointerEvent(type, { bubbles: type !== 'pointerenter', cancelable: true, pointerType, button: 0, ...init }),
	);
}

function drag(target: Element, movementY: number): void {
	pointer('pointermove', target, 'mouse', { buttons: 1, movementY });
}

function release(target: Element, pointerType = 'mouse'): void {
	pointer('pointerup', target, pointerType);
	mouse('mouseup', target);
}

async function pressTrigger(fixture: Fixture): Promise<void> {
	vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
	pointer('pointerdown', get('trigger'), 'mouse');
	mouse('mousedown', get('trigger'));
	await settle(fixture);
	expect(accessible('listbox')).not.toBeNull();
}

async function after(fixture: Fixture, ms: number): Promise<void> {
	vi.advanceTimersByTime(ms);
	await settle(fixture);
}

const FONTS = [
	option('sans', 'Sans-serif'),
	option('serif', 'Serif'),
	option('mono', 'Monospace'),
	option('cursive', 'Cursive'),
];

describe('<Select.Item /> quick selection', () => {
	afterEach(() => {
		vi.useRealTimers();
	});

	it('calls onClick once for a click made after the opening delay [sel-106]', async () => {
		const fixture = await render((host) => {
			host.options.set([option('a'), option('b')]);
		});

		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(accessible('listbox')).not.toBeNull();
		});
		await wait(500);
		await userEvent.click(item('b'));

		await until(fixture, () => {
			expect(get('trigger').getAttribute('aria-expanded')).toBe('false');
		});
		expect(fixture.componentInstance.clicks).toEqual(['b']);
		expect(fixture.componentInstance.changes).toEqual(['b']);
	});

	it('should not select an item on quick mouseup when showing a placeholder (no null item) [sel-107]', async () => {
		const fixture = await render((host) => {
			host.options.set(FONTS);
		});
		expect(value()).toBe('Select font');

		await pressTrigger(fixture);
		const sans = item('Sans-serif');
		pointer('pointermove', sans, 'mouse', { movementX: 1, movementY: 1 });
		mouse('mousemove', sans);

		await after(fixture, 250);
		release(sans);
		await settle(fixture);

		expect(value()).toBe('Select font');
		expect(fixture.componentInstance.changes).toEqual([]);
	});

	it('should not select a disabled item via drag-to-select [sel-111]', async () => {
		const fixture = await render((host) => {
			host.options.set([option('one', 'one', true), option('two')]);
		});

		await pressTrigger(fixture);
		const one = item('one');
		pointer('pointerenter', one, 'mouse');
		for (let moves = 0; moves < 4; moves += 1) drag(one, 2);

		await after(fixture, 100);
		release(one);
		await settle(fixture);

		expect(fixture.componentInstance.changes).toEqual([]);
		expect(value()).toBe('Select font');
	});

	it('should not select on mouseup that follows a touch interaction [sel-112]', async () => {
		const fixture = await render();

		await pressTrigger(fixture);
		const one = item('one');
		pointer('pointerenter', one, 'touch');

		await after(fixture, 500);
		release(one, 'touch');
		await settle(fixture);

		expect(fixture.componentInstance.changes).toEqual([]);
		expect(value()).toBe('Select font');
	});

	it('focuses the selected item after drag-to-select so arrow navigation continues from it [sel-115]', async () => {
		const fixture = await render((host) => {
			host.multiple.set(true);
			host.highlightItemOnHover.set(false);
			host.options.set([option('one'), option('two'), option('three')]);
		});

		await pressTrigger(fixture);
		const two = item('two');
		pointer('pointerenter', two, 'mouse');
		drag(two, 8);

		expect(document.activeElement).not.toBe(two);

		await after(fixture, 500);
		release(two);
		await settle(fixture);

		expect(two.getAttribute('aria-selected')).toBe('true');
		expect(document.activeElement).toBe(two);

		two.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
		await until(fixture, () => {
			expect(document.activeElement).toBe(item('three'));
		});
	});

	it('should accumulate drag-to-select movement across items [sel-113]', async () => {
		const fixture = await render((host) => {
			host.initial.set('one');
			host.options.set([option('one'), option('two'), option('three')]);
		});

		await pressTrigger(fixture);
		const two = item('two');
		pointer('pointerenter', two, 'mouse');
		drag(two, 4);
		const three = item('three');
		pointer('pointerenter', three, 'mouse');
		drag(three, 4);

		await after(fixture, 100);
		release(three);
		await settle(fixture);

		expect(value()).toBe('three');
	});

	it('should select via drag-to-select when hover highlighting is disabled [sel-114]', async () => {
		const fixture = await render((host) => {
			host.highlightItemOnHover.set(false);
		});

		await pressTrigger(fixture);
		const two = item('two');
		pointer('pointerenter', two, 'mouse');
		drag(two, 8);
		await settle(fixture);
		expect(two.hasAttribute('data-highlighted')).toBe(false);

		await after(fixture, 500);
		release(two);
		await settle(fixture);

		expect(value()).toBe('two');
	});

	it('should not treat small pointer movement as drag-to-select [sel-116]', async () => {
		const fixture = await render((host) => {
			host.initial.set('one');
		});
		expect(value()).toBe('one');

		await pressTrigger(fixture);
		const two = item('two');
		pointer('pointerenter', two, 'mouse');
		drag(two, 2);

		await after(fixture, 100);
		release(two);
		await settle(fixture);

		expect(value()).toBe('one');
	});

	it('should allow small pointer movement to select after the opening delay [sel-117]', async () => {
		const fixture = await render((host) => {
			host.initial.set('one');
		});

		await pressTrigger(fixture);
		const two = item('two');
		pointer('pointerenter', two, 'mouse');
		drag(two, 2);

		await after(fixture, 500);
		release(two);
		await settle(fixture);

		expect(value()).toBe('two');
	});

	it('should ignore an opening click that did not start on the item [sel-118]', async () => {
		const fixture = await render((host) => {
			host.highlightItemOnHover.set(false);
		});

		await pressTrigger(fixture);
		const one = item('one');
		release(one);
		mouse('click', one, 1);
		await settle(fixture);

		expect(value()).toBe('Select font');
	});
});
