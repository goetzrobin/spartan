import { ChangeDetectionStrategy, Component, Directive, forwardRef, input, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BRN_POPOVER_ANCHOR_SOURCE, BrnPopover, type BrnPopoverAnchorSource, BrnPopoverImports } from '../index';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Directive({
	selector: '[brnTestAnchored]',
	providers: [{ provide: BRN_POPOVER_ANCHOR_SOURCE, useExisting: forwardRef(() => Anchored) }],
	hostDirectives: [{ directive: BrnPopover, inputs: ['anchor'] }],
})
class Anchored implements BrnPopoverAnchorSource {
	public readonly source = input<Element | null>(null);

	public positioningAnchor(): Element | null {
		return this.source();
	}
}

@Component({
	imports: [BrnPopoverImports, Anchored],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="display: flex; justify-content: space-between; padding: 40px">
			<div brnTestAnchored [source]="sourceOn() ? source : null" [anchor]="inputOn() ? given : null">
				<button brnPopoverTrigger id="trigger">Open</button>
				<div brnPopoverContent *brnPopoverPortal data-testid="content" style="width: 80px">Popup</div>
			</div>
			<div #given id="given" style="width: 60px; height: 30px; margin-top: 120px">Given</div>
			<div #source id="source" style="width: 60px; height: 30px; margin-top: 240px">Source</div>
		</div>
	`,
})
class SourceHost {
	public readonly sourceOn = signal(true);
	public readonly inputOn = signal(true);
}

const byId = (id: string) => document.getElementById(id);
const content = () => document.querySelector<HTMLElement>('[data-testid="content"]');
const NEAR = 16;

function placedBelow(id: string): boolean {
	const popup = content()?.getBoundingClientRect();
	const target = byId(id)?.getBoundingClientRect();
	if (popup === undefined || target === undefined) return false;
	return Math.abs(popup.top - target.bottom) < NEAR && popup.left < target.right && popup.right > target.left;
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

describe.each(brnChangeDetectionModes)('BrnPopover anchor source (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	let fixture: ComponentFixture<SourceHost>;

	async function open(sourceOn: boolean, inputOn: boolean): Promise<void> {
		fixture = TestBed.createComponent(SourceHost);
		fixture.componentInstance.sourceOn.set(sourceOn);
		fixture.componentInstance.inputOn.set(inputOn);
		await settle(fixture);
		byId('trigger')?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' }));
		byId('trigger')?.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
		await settle(fixture);
	}

	afterEach(() => {
		fixture.destroy();
	});

	it('positions against the anchor source before the anchor input', async () => {
		await open(true, true);
		expect(placedBelow('source')).toBe(true);
	});

	it('falls back to the anchor input, then the trigger, while the source gives no anchor', async () => {
		await open(false, true);
		expect(placedBelow('given')).toBe(true);
		fixture.componentInstance.inputOn.set(false);
		await settle(fixture);
		expect(placedBelow('trigger')).toBe(true);
	});

	it('follows the anchor source while open', async () => {
		await open(false, false);
		expect(placedBelow('trigger')).toBe(true);
		fixture.componentInstance.sourceOn.set(true);
		await settle(fixture);
		expect(placedBelow('source')).toBe(true);
	});
});
