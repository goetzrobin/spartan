import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnCollapsibleChangeDetails } from '@spartan-ng/brain/collapsible-next';
import { HlmCollapsibleImports } from '../index';

@Component({
	imports: [HlmCollapsibleImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-collapsible
			[disabled]="disabled()"
			orientation="horizontal"
			(expandedChange)="changes.push($event)"
			(expandedChangeDetails)="details.push($event)"
		>
			<button hlmCollapsibleTrigger>Toggle</button>
			<div *hlmCollapsiblePresence hlmCollapsibleContent>lazy</div>
		</hlm-collapsible>
		<hlm-collapsible orientation="horizontal">
			<hlm-collapsible-content id="kept" hiddenUntilFound>kept</hlm-collapsible-content>
		</hlm-collapsible>
	`,
})
class Host {
	public readonly disabled = signal(false);
	public readonly changes: boolean[] = [];
	public readonly details: BrnCollapsibleChangeDetails[] = [];
}

@Component({
	imports: [HlmCollapsibleImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div hlmCollapsible [(expanded)]="expanded">
			<button hlmCollapsibleTrigger type="submit" [disabled]="off()">Toggle</button>
			<div *hlmCollapsiblePresence="let none; keepMounted: true" hlmCollapsibleContent>kept lazily</div>
		</div>
	`,
})
class TwoWay {
	public readonly expanded = signal(true);
	public readonly off = signal(false);
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
	}
	fixture.detectChanges();
}

function one(fixture: ComponentFixture<unknown>, selector: string): HTMLElement {
	const element = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(selector);
	if (element === null) throw new Error(`no element matches ${selector}`);
	return element;
}

describe('HlmCollapsible (next)', () => {
	it('names its parts with data-slot and keeps the content a block', async () => {
		const fixture = TestBed.createComponent(Host);
		await settle(fixture);
		expect(one(fixture, 'hlm-collapsible').dataset['slot']).toBe('collapsible');
		expect(one(fixture, 'button').dataset['slot']).toBe('collapsible-trigger');
		const kept = one(fixture, '#kept');
		expect(kept.dataset['slot']).toBe('collapsible-content');
		expect(kept).toHaveClass('block');
		expect(kept).toHaveAttribute('hidden', 'until-found');
		expect(kept).toHaveAttribute('data-orientation', 'horizontal');
	});

	it('toggles on a press, reports the change and mounts the presence template only while open', async () => {
		const fixture = TestBed.createComponent(Host);
		await settle(fixture);
		expect((fixture.nativeElement as HTMLElement).textContent).not.toContain('lazy');

		one(fixture, 'button').click();
		await settle(fixture);
		expect(fixture.componentInstance.changes).toEqual([true]);
		expect(fixture.componentInstance.details.map((sent) => sent.reason)).toEqual(['trigger-press']);
		expect(one(fixture, 'hlm-collapsible')).toHaveAttribute('data-open');
		expect((fixture.nativeElement as HTMLElement).textContent).toContain('lazy');

		one(fixture, 'button').click();
		await settle(fixture);
		expect(fixture.componentInstance.changes).toEqual([true, false]);
		expect((fixture.nativeElement as HTMLElement).textContent).not.toContain('lazy');
	});

	it('passes disabled to the trigger and ignores presses', async () => {
		const fixture = TestBed.createComponent(Host);
		fixture.componentInstance.disabled.set(true);
		await settle(fixture);
		expect(one(fixture, 'button')).toBeDisabled();
		expect(one(fixture, 'hlm-collapsible')).toHaveAttribute('data-disabled');
		one(fixture, 'button').click();
		await settle(fixture);
		expect(fixture.componentInstance.changes).toEqual([]);
	});

	it('binds expanded two ways, forwards the trigger inputs and keeps a presence template mounted', async () => {
		const fixture = TestBed.createComponent(TwoWay);
		await settle(fixture);
		const button = one(fixture, 'button');
		expect(button).toHaveAttribute('type', 'submit');
		expect(button).toHaveAttribute('aria-expanded', 'true');

		button.click();
		await settle(fixture);
		expect(fixture.componentInstance.expanded()).toBe(false);
		expect(one(fixture, '[data-slot="collapsible-content"]')).toHaveAttribute('hidden');

		fixture.componentInstance.off.set(true);
		await settle(fixture);
		expect(button).toBeDisabled();
		expect(button).toHaveAttribute('data-disabled');
	});
});
