import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnHoverCardImports } from '../index';
import { find, get, isOpen, moveOver, pointer, settle, wait } from './brn-hover-card-test-helpers';

@Component({
	imports: [BrnHoverCardImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnHoverCard style="display: block; margin: 100px">
			<a brnHoverCardTrigger href="#outer" [delay]="0" [closeDelay]="30" data-testid="outer-trigger">Outer</a>
			<div brnHoverCardPopup *brnHoverCardPortal data-testid="outer">
				<p>Outer content</p>
				<div brnHoverCard [keepMounted]="keepInner()">
					<a brnHoverCardTrigger href="#inner" [delay]="0" [closeDelay]="innerCloseDelay()" data-testid="inner-trigger">
						Inner
					</a>
					@if (innerPortal()) {
						<div brnHoverCardPopup *brnHoverCardPortal data-testid="inner">Inner content</div>
					}
				</div>
			</div>
		</div>
		<button data-testid="after">After</button>
	`,
})
class NestedHost {
	public readonly keepInner = signal(false);
	public readonly innerPortal = signal(true);
	public readonly innerCloseDelay = signal(30);
}

describe('BrnHoverCard inside a hover card', () => {
	let fixture: ComponentFixture<NestedHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(NestedHost);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	async function openOuter(): Promise<void> {
		pointer('pointerenter', get('outer-trigger'));
		await settle(fixture, 20);
		pointer('pointerleave', get('outer-trigger'), get('outer'));
		pointer('pointerenter', get('outer'));
		await settle(fixture);
		expect(isOpen('outer')).toBe(true);
	}

	async function openInner(): Promise<void> {
		pointer('pointerenter', get('inner-trigger'));
		await settle(fixture, 20);
		expect(isOpen('inner')).toBe(true);
	}

	async function moveIntoInner(): Promise<void> {
		pointer('pointerleave', get('inner-trigger'), get('inner'));
		pointer('pointerleave', get('outer'), get('inner'));
		pointer('pointerenter', get('inner'));
		moveOver(get('inner'));
		await settle(fixture, 80);
	}

	async function comeToInnerFromThePage(): Promise<void> {
		pointer('pointerenter', get('inner'));
		moveOver(get('inner'));
		await settle(fixture, 80);
	}

	function leaveInnerToThePage(): void {
		pointer('pointerleave', get('inner'), get('after'));
		moveOver(document);
	}

	it('keeps the outer card open while the pointer is on the inner trigger [pc-21]', async () => {
		await openOuter();
		await openInner();
		await settle(fixture, 80);
		expect(isOpen('outer')).toBe(true);
		expect(isOpen('inner')).toBe(true);
	});

	it('keeps the outer card open after a click on the inner trigger [pc-19]', async () => {
		await openOuter();
		const trigger = get('inner-trigger');
		trigger.addEventListener('click', (event) => event.preventDefault(), { once: true });
		trigger.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'mouse', bubbles: true }));
		trigger.click();
		await settle(fixture, 80);
		expect(isOpen('outer')).toBe(true);
	});

	it('keeps both open while the pointer is in the inner card, and closes both when it leaves for the page [pc-23, pc-25]', async () => {
		await openOuter();
		await openInner();
		await moveIntoInner();
		expect(isOpen('outer')).toBe(true);
		expect(isOpen('inner')).toBe(true);
		leaveInnerToThePage();
		await settle(fixture, 80);
		expect(find('inner')).toBeNull();
		expect(find('outer')).toBeNull();
	});

	it('keeps both open when the pointer slips from the inner card to the page and comes back within the close delay', async () => {
		await openOuter();
		await openInner();
		await moveIntoInner();
		leaveInnerToThePage();
		await wait(5);
		await comeToInnerFromThePage();
		expect(isOpen('outer')).toBe(true);
		expect(isOpen('inner')).toBe(true);
		leaveInnerToThePage();
		await settle(fixture, 80);
		expect(find('inner')).toBeNull();
		expect(find('outer')).toBeNull();
	});

	it('closes both when the pointer comes back only after the close delay has ended', async () => {
		await openOuter();
		await openInner();
		await moveIntoInner();
		const inner = get('inner');
		leaveInnerToThePage();
		await wait(60);
		pointer('pointerenter', inner);
		moveOver(inner);
		await settle(fixture, 80);
		expect(find('inner')).toBeNull();
		expect(find('outer')).toBeNull();
	});

	it('keeps both open when the pointer crosses a gap between the outer card and the inner one', async () => {
		await openOuter();
		await openInner();
		pointer('pointerleave', get('inner-trigger'), get('after'));
		pointer('pointerleave', get('outer'), get('after'));
		moveOver(document);
		await wait(5);
		await comeToInnerFromThePage();
		expect(isOpen('outer')).toBe(true);
		expect(isOpen('inner')).toBe(true);
	});

	it('waits for the inner card, whose close delay is longer, and then closes both', async () => {
		fixture.componentInstance.innerCloseDelay.set(200);
		await settle(fixture);
		await openOuter();
		await openInner();
		await moveIntoInner();
		leaveInnerToThePage();
		await settle(fixture, 80);
		expect([isOpen('outer'), isOpen('inner')]).toEqual([true, true]);
		await comeToInnerFromThePage();
		await settle(fixture, 250);
		expect([isOpen('outer'), isOpen('inner')]).toEqual([true, true]);
		leaveInnerToThePage();
		await settle(fixture, 320);
		expect(find('inner')).toBeNull();
		expect(find('outer')).toBeNull();
	});

	it('closes both when focus leaves the outer trigger, although the pointer reaches the inner card', async () => {
		get('outer-trigger').focus();
		await openOuter();
		await openInner();
		get('after').focus();
		await moveIntoInner();
		expect(find('outer')).toBeNull();
		expect(find('inner')).toBeNull();
	});

	it('closes the outer card when focus leaves its trigger while the pointer rests on the card', async () => {
		get('outer-trigger').focus();
		await openOuter();
		get('after').focus();
		await settle(fixture, 80);
		expect(find('outer')).toBeNull();
	});

	it('keeps the outer card when the pointer comes back to it before its close delay ends, and the inner one opens again [pc-22]', async () => {
		await openOuter();
		await openInner();
		await moveIntoInner();
		leaveInnerToThePage();
		await wait(5);
		pointer('pointerenter', get('outer'));
		await settle(fixture, 80);
		expect(isOpen('outer')).toBe(true);
		expect(find('inner')).toBeNull();
		await openInner();
		await moveIntoInner();
		expect(isOpen('outer')).toBe(true);
		expect(isOpen('inner')).toBe(true);
	});

	it('closes the outer card on leave after the inner card lost its content while open [pc-26]', async () => {
		await openOuter();
		await openInner();
		fixture.componentInstance.innerPortal.set(false);
		await settle(fixture, 20);
		expect(find('inner')).toBeNull();
		expect(isOpen('outer')).toBe(true);
		pointer('pointerleave', get('outer'), get('after'));
		await settle(fixture, 80);
		expect(find('outer')).toBeNull();
	});

	it('closes the outer card on leave while a kept-mounted inner card is closed [pc-27, old-hc-4]', async () => {
		fixture.componentInstance.keepInner.set(true);
		await settle(fixture);
		await openOuter();
		await openInner();
		pointer('pointerleave', get('inner-trigger'), get('outer'));
		moveOver(document);
		await settle(fixture, 80);
		expect(get('inner').parentElement?.hidden).toBe(true);
		expect(isOpen('outer')).toBe(true);
		pointer('pointerleave', get('outer'), get('after'));
		await settle(fixture, 80);
		expect(find('outer')).toBeNull();
	});
});
