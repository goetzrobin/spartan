import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { BrnCompositeImports } from '@spartan-ng/brain/composite-next';
import { render, screen } from '@testing-library/angular';
import { userEvent } from 'vitest/browser';
import { BrnButton } from './brn-button';

@Component({
	imports: [BrnButton],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<a brnButton data-testid="anchor" [attr.href]="href()" (click)="clicks.set(clicks() + 1)">Anchor</a>
	`,
})
class AnchorHost {
	public readonly href = signal<string | null>('#anchor-target');
	public readonly clicks = signal(0);
}

@Component({
	imports: [BrnButton],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<a brnButton href="#link-target" data-testid="link" [disabled]="disabled()" (click)="clicked($event)">Link</a>
	`,
})
class LinkHost {
	public readonly disabled = signal(false);
	public readonly clicks = signal(0);

	public clicked(event: Event): void {
		event.preventDefault();
		this.clicks.update((count) => count + 1);
	}
}

@Component({
	selector: 'brn-test-id-button',
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [BrnButton],
	template: `
		<ng-content />
	`,
})
class HostDirectiveButton {}

@Component({
	imports: [BrnButton, HostDirectiveButton],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button brnButton data-testid="generated">Generated</button>
		<button brnButton data-testid="bound" [id]="boundId()">Bound</button>
		<button brnButton data-testid="static" id="static-id">Static</button>
		<brn-test-id-button id="host-id">Host</brn-test-id-button>
	`,
})
class IdHost {
	public readonly boundId = signal('first-id');
}

@Component({
	imports: [BrnButton, BrnCompositeImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCompositeRoot orientation="horizontal" enableHomeAndEndKeys>
			<button brnButton brnCompositeItem>First</button>
			<button brnButton brnCompositeItem disabled focusableWhenDisabled>Disabled</button>
			<button brnButton brnCompositeItem pending>Pending</button>
			<button brnButton brnCompositeItem>Last</button>
		</div>
	`,
})
class ToolbarHost {}

describe('BrnButton hosts', () => {
	it('leaves an enabled anchor without tabindex and lets clicks through [ng-btn-3]', async () => {
		const { fixture } = await render(LinkHost);
		const link = screen.getByTestId('link');
		expect(link).not.toHaveAttribute('tabindex');
		expect(link).not.toHaveAttribute('role');
		await userEvent.click(link);
		expect(fixture.componentInstance.clicks()).toBe(1);
	});

	it('removes tabindex and data-disabled when the anchor is enabled again [ng-btn-4]', async () => {
		const { fixture } = await render(LinkHost);
		const link = screen.getByTestId('link');
		fixture.componentInstance.disabled.set(true);
		await fixture.whenStable();
		expect(link).toHaveAttribute('tabindex', '-1');
		expect(link).toHaveAttribute('data-disabled', '');

		fixture.componentInstance.disabled.set(false);
		await fixture.whenStable();
		expect(link).not.toHaveAttribute('tabindex');
		expect(link).not.toHaveAttribute('data-disabled');
	});

	it('keeps link semantics while an anchor has an href, and makes it a button without one [ng-btn-14]', async () => {
		const { fixture } = await render(AnchorHost);
		const anchor = screen.getByTestId('anchor');
		expect(anchor).toHaveAttribute('href', '#anchor-target');
		expect(anchor).not.toHaveAttribute('role');
		expect(anchor).not.toHaveAttribute('tabindex');

		fixture.componentInstance.href.set(null);
		await fixture.whenStable();
		expect(anchor).toHaveAttribute('role', 'button');
		expect(anchor).toHaveAttribute('tabindex', '0');
		anchor.focus();
		await userEvent.keyboard('{Enter}');
		await userEvent.keyboard(' ');
		expect(fixture.componentInstance.clicks()).toBe(2);

		fixture.componentInstance.href.set('#anchor-target');
		await fixture.whenStable();
		expect(anchor).not.toHaveAttribute('role');
		expect(anchor).not.toHaveAttribute('tabindex');
	});

	it('gives a button a generated id and keeps an id from a binding or an attribute [ng-btn-15]', async () => {
		const { fixture } = await render(IdHost);
		expect(screen.getByTestId('generated').id).toMatch(/^brn-button-/);
		expect(screen.getByTestId('static')).toHaveAttribute('id', 'static-id');
		const bound = screen.getByTestId('bound');
		expect(bound).toHaveAttribute('id', 'first-id');

		fixture.componentInstance.boundId.set('second-id');
		await fixture.whenStable();
		expect(bound).toHaveAttribute('id', 'second-id');
		expect(screen.getByRole('button', { name: 'Host' })).toHaveAttribute('id', 'host-id');
	});

	it('lets arrow, Home and End navigation pass through a focusable disabled or pending button [ng-btn-16]', async () => {
		await render(ToolbarHost);
		const [first, disabled, pending, last] = ['First', 'Disabled', 'Pending', 'Last'].map((name) =>
			screen.getByRole('button', { name }),
		);
		first?.focus();

		await userEvent.keyboard('{ArrowRight}');
		expect(disabled).toHaveFocus();
		await userEvent.keyboard('{ArrowRight}');
		expect(pending).toHaveFocus();
		await userEvent.keyboard('{ArrowRight}');
		expect(last).toHaveFocus();
		await userEvent.keyboard('{ArrowLeft}');
		expect(pending).toHaveFocus();
		await userEvent.keyboard('{Home}');
		expect(first).toHaveFocus();
		await userEvent.keyboard('{ArrowRight}');
		expect(disabled).toHaveFocus();
		await userEvent.keyboard('{End}');
		expect(last).toHaveFocus();
	});
});
