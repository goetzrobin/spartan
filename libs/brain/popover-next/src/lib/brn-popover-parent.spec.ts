import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ComponentFixtureAutoDetect, TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '../index';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button brnPopoverTrigger>Open</button>
	`,
})
class LoneTrigger {}

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopoverContent>Popup</div>
	`,
})
class LoneContent {}

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button brnPopoverClose>Close</button>
	`,
})
class LoneClose {}

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [defaultOpen]="true">
			<button brnPopoverTrigger>Open</button>
			<div brnPopoverContent *brnPopoverPortal data-testid="content">
				<p data-testid="child">Hello</p>
				<button brnPopoverClose>Close</button>
			</div>
		</div>
	`,
})
class Children {}

describe.each(brnChangeDetectionModes)('BrnPopover parts outside a popover (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	it('a trigger without a popover throws a clear error [trigger-2]', () => {
		TestBed.configureTestingModule({
			providers: [{ provide: ComponentFixtureAutoDetect, useValue: _mode === 'zoneless' }],
		});
		expect(() => TestBed.createComponent(LoneTrigger).detectChanges()).toThrow(
			'BrnPopover: brnPopoverTrigger must be placed inside an element with brnPopover, or given a handle.',
		);
	});

	it('content without a popover throws a clear error [popup-2]', () => {
		expect(() => TestBed.createComponent(LoneContent)).toThrow(
			'BrnPopover: brnPopoverContent must be placed inside an element with brnPopover.',
		);
	});

	it('a Close part without a popover throws a clear error', () => {
		expect(() => TestBed.createComponent(LoneClose)).toThrow(
			'BrnPopover: brnPopoverClose must be placed inside an element with brnPopover.',
		);
	});

	it('renders the children of the content [root-6, popup-4]', async () => {
		const fixture = TestBed.createComponent(Children);
		fixture.detectChanges();
		await fixture.whenStable();
		const child = document.querySelector('[data-testid="child"]');
		expect(child?.textContent).toBe('Hello');
		expect(child?.parentElement?.getAttribute('data-testid')).toBe('content');
	});
});
