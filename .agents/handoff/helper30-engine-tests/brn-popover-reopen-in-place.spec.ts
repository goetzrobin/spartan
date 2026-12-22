import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '../index';
import { clickMouse, find, get, settle, until } from './brn-popover-dismiss-testing.test';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [open]="open()" [suspended]="suspended()" (openChange)="open.set($event)">
			@for (name of triggers(); track name) {
				<button
					brnPopoverTrigger
					[attr.data-testid]="name"
					style="position: fixed; top: 20px; width: 60px"
					[style.left.px]="left[name]"
				>
					{{ name }}
				</button>
			}
			<div brnPopoverPopup *brnPopoverPortal class="fading" data-testid="popup" style="width: 60px">Popup</div>
		</div>
	`,
})
class ReopenHost {
	public readonly left: Record<string, number> = { first: 20, second: 220, third: 420 };
	public readonly triggers = signal(['first', 'second', 'third']);
	public readonly open = signal(false);
	public readonly suspended = signal(false);
}

const FADING = '.fading { transition: opacity 10s !important } .fading[data-ending-style] { opacity: 0 }';

const leftOf = (id: string) => get(id).getBoundingClientRect().left;

describe.each(brnChangeDetectionModes)('BrnPopover opened again during its exit (%s)', (_mode, providers) => {
	let style: HTMLStyleElement;

	beforeEach(() => {
		style = document.head.appendChild(document.createElement('style'));
		style.textContent = FADING;
	});

	afterEach(() => {
		style.remove();
	});

	async function openAtSecond(): Promise<ComponentFixture<ReopenHost>> {
		TestBed.configureTestingModule({ providers });
		const fixture = TestBed.createComponent(ReopenHost);
		await settle(fixture);
		clickMouse(get('second'));
		await until(fixture, () => find('popup') !== null);
		await settle(fixture);
		expect(leftOf('popup')).toBeCloseTo(leftOf('second'), 0);
		return fixture;
	}

	async function close(fixture: ComponentFixture<ReopenHost>): Promise<void> {
		fixture.componentInstance.open.set(false);
		await settle(fixture);
		expect(get('popup').hasAttribute('data-ending-style')).toBe(true);
	}

	it('stays at its trigger when its open input turns true again', async () => {
		const fixture = await openAtSecond();
		await close(fixture);
		fixture.componentInstance.open.set(true);
		await settle(fixture);
		expect(leftOf('popup')).toBeCloseTo(leftOf('second'), 0);
		expect(get('second').getAttribute('aria-expanded')).toBe('true');
	});

	it('stays at its trigger when a suspension ends under an open input that is true', async () => {
		const fixture = await openAtSecond();
		fixture.componentInstance.suspended.set(true);
		await settle(fixture);
		fixture.componentInstance.open.set(true);
		fixture.componentInstance.suspended.set(false);
		await settle(fixture);
		expect(leftOf('popup')).toBeCloseTo(leftOf('second'), 0);
		expect(get('second').getAttribute('aria-expanded')).toBe('true');
	});

	it('is visible when its trigger went away during the exit', async () => {
		const fixture = await openAtSecond();
		await close(fixture);
		fixture.componentInstance.triggers.set(['first', 'third']);
		await settle(fixture);
		fixture.componentInstance.open.set(true);
		await settle(fixture);
		expect(get('popup').hasAttribute('data-open')).toBe(true);
		expect(document.querySelector('[data-anchor-hidden]')).toBeNull();
	});
});
