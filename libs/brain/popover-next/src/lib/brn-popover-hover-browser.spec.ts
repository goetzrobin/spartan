import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnPopoverImports } from '../index';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

const template = (tabindex: string) => `
		<button data-testid="before">Before</button>
		<div brnPopover>
			<button brnPopoverTrigger openOnHover [delay]="0" ${tabindex} data-testid="trigger">Toggle</button>
			<div brnPopoverContent *brnPopoverPortal class="slow-exit" data-testid="content">
				<button>Inside</button>
			</div>
		</div>
		<button data-testid="after">After</button>
	`;

@Component({ imports: [BrnPopoverImports], changeDetection: ChangeDetectionStrategy.OnPush, template: template('') })
class TabHost {}

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: template('tabindex="-1"'),
})
class UntabbableHost {}

const css = `
	.slow-exit[data-ending-style] { animation: brn-slow-exit 10s linear forwards !important; }
	@keyframes brn-slow-exit { from { opacity: 1; } to { opacity: 0.01; } }
`;

function get(id: string): HTMLElement {
	const element = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function pointer(type: string, target: Element): void {
	target.dispatchEvent(new PointerEvent(type, { pointerType: 'mouse', relatedTarget: get('after') }));
}

describe.each(brnChangeDetectionModes)('BrnPopover opened by hover, in a browser (%s)', (_mode, providers) => {
	const style = document.createElement('style');

	beforeAll(() => {
		style.textContent = css;
		document.head.append(style);
	});

	afterAll(() => {
		style.remove();
	});

	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	async function openedByHover(tabIndex = 0): Promise<ComponentFixture<unknown>> {
		const fixture = TestBed.createComponent(tabIndex === 0 ? TabHost : UntabbableHost);
		await settle(fixture);
		pointer('pointerenter', get('trigger'));
		await wait(20);
		await settle(fixture);
		expect(get('trigger').getAttribute('aria-expanded')).toBe('true');
		return fixture;
	}

	it.each([
		{ shift: false, destination: 'after' },
		{ shift: true, destination: 'before' },
	])(
		'Tab with shift $shift from the trigger goes to $destination and keeps it open [trigger-16-17]',
		async ({ shift, destination }) => {
			const fixture = await openedByHover();
			get('trigger').focus();
			await userEvent.keyboard(shift ? '{Shift>}{Tab}{/Shift}' : '{Tab}');
			await settle(fixture);
			expect(document.activeElement).toBe(get(destination));
			expect(get('trigger').getAttribute('aria-expanded')).toBe('true');
		},
	);

	it.each([
		{ tabIndex: 0, destination: 'trigger' },
		{ tabIndex: -1, destination: 'after' },
	])(
		'Tab from before reaches $destination with tabIndex $tabIndex [trigger-18-19]',
		async ({ tabIndex, destination }) => {
			const fixture = await openedByHover(tabIndex);
			get('before').focus();
			await userEvent.keyboard('{Tab}');
			await settle(fixture);
			expect(document.activeElement).toBe(get(destination));
			expect(get('trigger').getAttribute('aria-expanded')).toBe('true');
		},
	);

	it('reopens at once when the trigger is hovered again during the exit animation [root-20]', async () => {
		const fixture = await openedByHover();
		pointer('pointerleave', get('trigger'));
		const away = get('after').getBoundingClientRect();
		document.dispatchEvent(
			new PointerEvent('pointermove', { pointerType: 'mouse', clientX: away.right + 200, clientY: away.bottom + 200 }),
		);
		await wait(20);
		await settle(fixture);
		expect(get('content').hasAttribute('data-ending-style')).toBe(true);
		pointer('pointerenter', get('trigger'));
		await settle(fixture);
		expect(get('content').hasAttribute('data-open')).toBe(true);
		expect(get('content').hasAttribute('data-closed')).toBe(false);
	});
});
