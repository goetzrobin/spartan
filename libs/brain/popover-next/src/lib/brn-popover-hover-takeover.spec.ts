import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports, createBrnPopoverHandle } from '../index';
import { find, get, settle, until } from './brn-popover-dismiss-testing.test';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [handle]="handle" [modal]="false">
			<button brnPopoverTrigger payload="A" openOnHover [delay]="0" [closeDelay]="0" data-testid="a">A</button>
			<button brnPopoverTrigger payload="B" openOnHover [delay]="0" [closeDelay]="0" data-testid="b">B</button>
			<div brnPopoverPopup *brnPopoverPortal="let context; handle: handle" data-testid="popup">
				Details for {{ context.payload }}
			</div>
		</div>
	`,
})
class MultipleTriggersHost {
	public readonly handle = createBrnPopoverHandle<string>();
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function pointer(target: Element, type: string): void {
	target.dispatchEvent(
		new PointerEvent(type, {
			pointerType: 'mouse',
			bubbles: type === 'pointermove',
			relatedTarget: document.body,
			clientX: 0,
			clientY: 0,
		}),
	);
}

function hover(target: Element): void {
	pointer(target, 'pointerenter');
	pointer(target, 'pointermove');
}

describe.each(brnChangeDetectionModes)('BrnPopover hover intent across triggers (%s)', (_mode, providers) => {
	let fixture: ComponentFixture<MultipleTriggersHost>;

	beforeEach(async () => {
		TestBed.configureTestingModule({ providers });
		fixture = TestBed.createComponent(MultipleTriggersHost);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	const shows = (text: string) => find('popup')?.textContent?.trim() === text;

	async function clickOpenA(): Promise<void> {
		pointer(get('a'), 'pointerenter');
		get('a').click();
		await until(fixture, () => shows('Details for A'));
	}

	it('keeps a click-opened popup open when the pointer leaves its trigger [root-90]', async () => {
		await clickOpenA();

		pointer(get('a'), 'pointerleave');
		await wait(100);
		await settle(fixture);

		expect(shows('Details for A')).toBe(true);
	});

	it('closes on leave when hovering another trigger takes over a click-opened popup [root-88]', async () => {
		await clickOpenA();
		pointer(get('a'), 'pointerleave');
		hover(get('b'));
		await until(fixture, () => shows('Details for B'));

		pointer(get('b'), 'pointerleave');

		await until(fixture, () => find('popup') === null);
	});
});
