import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { HlmAlertDialogImports } from '../index';

@Component({
	imports: [HlmAlertDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<ng-container hlmAlertDialog>
			<button hlmAlertDialogTrigger data-testid="trigger">Open</button>
			<hlm-alert-dialog-content *hlmAlertDialogPortal data-testid="content" aria-describedby="given-description">
				<p hlmAlertDialogDescription>Own description</p>
			</hlm-alert-dialog-content>
		</ng-container>
	`,
})
class StaticHost {}

@Component({
	imports: [HlmAlertDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<ng-container hlmAlertDialog>
			<button hlmAlertDialogTrigger data-testid="trigger">Open</button>
			<hlm-alert-dialog-content *hlmAlertDialogPortal data-testid="content" [aria-describedby]="given()">
				@if (showDescription()) {
					<p hlmAlertDialogDescription id="own-description">Own description</p>
				} @else {
					<p hlmAlertDialogDescription id="other-description">Other description</p>
				}
			</hlm-alert-dialog-content>
		</ng-container>
	`,
})
class BoundHost {
	public readonly given = signal<string | null>('first');
	public readonly showDescription = signal(true);
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

async function open<T>(host: new () => T): Promise<ComponentFixture<T>> {
	const fixture = TestBed.createComponent(host);
	await settle(fixture);
	const trigger = document.querySelector<HTMLElement>('[data-testid="trigger"]');
	if (trigger !== null) await userEvent.click(trigger);
	await settle(fixture);
	return fixture;
}

const describedBy = () => document.querySelector('[data-testid="content"]')?.getAttribute('aria-describedby');

describe('HlmAlertDialog content with an aria-describedby of its own', () => {
	it('keeps a static aria-describedby over its description', async () => {
		const fixture = await open(StaticHost);
		expect(describedBy()).toBe('given-description');
		fixture.destroy();
	});

	it('follows a bound aria-describedby, and falls back to its description when it is null', async () => {
		const fixture = await open(BoundHost);
		expect(describedBy()).toBe('first');
		fixture.componentInstance.given.set(null);
		await settle(fixture);
		expect(describedBy()).toBe('own-description');
		fixture.destroy();
	});

	it('keeps a bound aria-describedby while its description changes', async () => {
		const fixture = await open(BoundHost);
		fixture.componentInstance.showDescription.set(false);
		await settle(fixture);
		expect(describedBy()).toBe('first');
		fixture.componentInstance.given.set(null);
		await settle(fixture);
		expect(describedBy()).toBe('other-description');
		fixture.destroy();
	});
});
