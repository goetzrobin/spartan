import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '../index';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<span id="label">Settings</span>
		<div brnPopover>
			<button brnPopoverTrigger id="static-trigger" aria-label="Static label">A</button>
		</div>
		<div brnPopover>
			<button brnPopoverTrigger [id]="boundId()" [attr.aria-label]="label()">B</button>
		</div>
		<div brnPopover>
			<button brnPopoverTrigger data-testid="labelled" [attr.aria-labelledby]="labelledBy()">C</button>
			<div brnPopoverContent *brnPopoverPortal>Popup</div>
		</div>
	`,
})
class AttrsHost {
	public readonly boundId = signal('bound-trigger');
	public readonly label = signal('Bound label');
	public readonly labelledBy = signal('label');
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	fixture.detectChanges();
	await fixture.whenStable();
}

describe.each(brnChangeDetectionModes)('BrnPopover keeps consumer attributes (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	it('keeps a static or bound trigger id [ngp-2]', async () => {
		const fixture = TestBed.createComponent(AttrsHost);
		await settle(fixture);
		expect(document.getElementById('static-trigger')?.textContent).toBe('A');
		expect(document.getElementById('bound-trigger')?.textContent).toBe('B');
	});

	it('throws when a bound trigger id changes, instead of showing a stale id', async () => {
		const fixture = TestBed.createComponent(AttrsHost);
		await settle(fixture);
		fixture.componentInstance.boundId.set('renamed');
		expect(() => fixture.detectChanges()).toThrow(
			`BrnPopover: a trigger's id cannot change once it is set, got "renamed".`,
		);
	});

	it('never overrides a static or bound aria-label, or a bound aria-labelledby [ngp-3-5]', async () => {
		const fixture = TestBed.createComponent(AttrsHost);
		await settle(fixture);
		const labelled = document.querySelector<HTMLElement>('[data-testid="labelled"]');
		labelled?.click();
		await settle(fixture);
		expect(labelled?.getAttribute('aria-expanded')).toBe('true');
		expect(document.getElementById('static-trigger')?.getAttribute('aria-label')).toBe('Static label');
		expect(document.getElementById('bound-trigger')?.getAttribute('aria-label')).toBe('Bound label');
		expect(labelled?.getAttribute('aria-labelledby')).toBe('label');
		fixture.componentInstance.label.set('Changed');
		await settle(fixture);
		expect(document.getElementById('bound-trigger')?.getAttribute('aria-label')).toBe('Changed');
	});
});
