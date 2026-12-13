import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { BrnHoverCardChangeDetails } from '@spartan-ng/brain/hover-card-next';
import { userEvent } from 'vitest/browser';
import { HlmHoverCardImports } from '../index';

@Component({
	imports: [HlmHoverCardImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div #target data-testid="target"></div>
		<ng-container hlmHoverCard [open]="open" (openChangeDetails)="record($event)">
			<a hlmHoverCardTrigger href="#profile" [delay]="0" [closeDelay]="0">&#64;spartan</a>
			<hlm-hover-card-content *hlmHoverCardPortal="let ctx; container: target" data-testid="content">
				The Angular UI library
			</hlm-hover-card-content>
		</ng-container>
	`,
})
class ForwardsHost {
	public readonly open = true;
	public readonly reasons: string[] = [];

	public record(details: BrnHoverCardChangeDetails): void {
		this.reasons.push(details.reason);
	}
}

describe('HlmHoverCard forwards', () => {
	it('renders the content in the portal container', async () => {
		const fixture = TestBed.createComponent(ForwardsHost);
		fixture.detectChanges();
		await fixture.whenStable();
		fixture.detectChanges();
		const target = document.querySelector('[data-testid="target"]');
		const content = document.querySelector('[data-testid="content"]');
		expect(content).not.toBeNull();
		expect(target?.contains(content)).toBe(true);
		fixture.destroy();
	});

	it('forwards openChangeDetails from the brain hover card', async () => {
		const fixture = TestBed.createComponent(ForwardsHost);
		fixture.detectChanges();
		await fixture.whenStable();
		await userEvent.keyboard('{Escape}');
		await fixture.whenStable();
		expect(fixture.componentInstance.reasons).toEqual(['escape-key']);
		fixture.destroy();
	});
});
