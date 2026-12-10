import { ChangeDetectionStrategy, Component, Directive, ElementRef, inject, signal } from '@angular/core';
import { By } from '@angular/platform-browser';
import { fireEvent, render, screen } from '@testing-library/angular';
import { userEvent } from 'vitest/browser';
import { BrnButton } from './brn-button';

const ANNOUNCE_WAIT = 150;

@Component({
	imports: [BrnButton],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form (submit)="onSubmit($event)">
			<input aria-label="Name" />
			<button
				[pending]="pending()"
				[disabled]="disabled()"
				[focusableWhenDisabled]="focusable()"
				(click)="clicks.set(clicks() + 1)"
				brnButton
				type="submit"
			>
				Save
			</button>
		</form>
		<button type="button">Elsewhere</button>
	`,
})
class Host {
	public readonly pending = signal(false);
	public readonly disabled = signal(false);
	public readonly focusable = signal(false);
	public readonly clicks = signal(0);
	public readonly submits = signal(0);

	public onSubmit(event: Event): void {
		event.preventDefault();
		this.submits.update((count) => count + 1);
	}
}

async function setup({ pending = true } = {}) {
	const view = await render(Host);
	view.fixture.componentInstance.pending.set(pending);
	await view.fixture.whenStable();
	return {
		view,
		host: view.fixture.componentInstance,
		button: screen.getByRole('button', { name: 'Save' }),
		field: screen.getByRole('textbox', { name: 'Name' }),
	};
}

function announcements(): Element[] {
	return Array.from(document.querySelectorAll('[aria-live] [aria-labelledby]'));
}

function wait(ms: number): Promise<void> {
	return new Promise((resolve) => {
		window.setTimeout(resolve, ms);
	});
}

describe('BrnButton pending', () => {
	it('sets data-pending and aria-disabled without the native disabled attribute [ngbtn-42]', async () => {
		const { button } = await setup();
		expect(button).toHaveAttribute('data-pending', '');
		expect(button).toHaveAttribute('aria-disabled', 'true');
		expect(button).not.toBeDisabled();
	});

	it('clears data-pending and aria-disabled when pending ends [ngbtn-43]', async () => {
		const { view, host, button } = await setup();
		host.pending.set(false);
		await view.fixture.whenStable();
		expect(button).not.toHaveAttribute('data-pending');
		expect(button).not.toHaveAttribute('aria-disabled');
	});

	it('sets aria-disabled on a pending non-native host [ngbtn-44]', async () => {
		await render(`<a data-testid="button" brnButton pending></a>`, { imports: [BrnButton] });
		expect(screen.getByTestId('button')).toHaveAttribute('aria-disabled', 'true');
	});

	it('lets a full disable take over a pending button [ngbtn-45]', async () => {
		const { view, host, button } = await setup();
		host.disabled.set(true);
		await view.fixture.whenStable();
		expect(button).toBeDisabled();
		expect(button).not.toHaveAttribute('aria-disabled');
	});

	it('keeps focus on the button when pending starts [ngbtn-46]', async () => {
		const { view, host, button } = await setup({ pending: false });
		button.focus();
		host.pending.set(true);
		await view.fixture.whenStable();
		expect(button).toHaveFocus();
	});

	it('runs click handlers and submits the form when not pending [ngbtn-47]', async () => {
		const { host, button, field } = await setup({ pending: false });
		await userEvent.click(button);
		expect(host.clicks()).toBe(1);
		expect(host.submits()).toBe(1);

		await userEvent.click(field);
		await userEvent.keyboard('{Enter}');
		expect(host.submits()).toBe(2);
	});

	it('ignores clicks while pending [ngbtn-48]', async () => {
		const { host, button } = await setup();
		await userEvent.click(button, { force: true });
		expect(host.clicks()).toBe(0);
		expect(host.submits()).toBe(0);
	});

	it('does not submit its form on Enter or Space while pending [ngbtn-49]', async () => {
		const { host, button } = await setup();
		button.focus();
		await userEvent.keyboard('{Enter}');
		await userEvent.keyboard(' ');
		expect(host.clicks()).toBe(0);
		expect(host.submits()).toBe(0);
	});

	it('does not submit its form on Enter in a field while pending [ngbtn-50]', async () => {
		const { host, field } = await setup();
		await userEvent.click(field);
		await userEvent.keyboard('{Enter}');
		expect(host.submits()).toBe(0);
	});

	it('ignores clicks on a pending focusable-when-disabled button [ngbtn-51]', async () => {
		const { view, host, button } = await setup();
		host.disabled.set(true);
		host.focusable.set(true);
		await view.fixture.whenStable();
		await userEvent.click(button, { force: true });
		expect(host.clicks()).toBe(0);
		expect(host.submits()).toBe(0);
	});

	it('does not follow the link of a pending anchor [ngbtn-52]', async () => {
		await render(`<a href="#brn-pending-link" brnButton pending>Open</a>`, { imports: [BrnButton] });
		await userEvent.click(screen.getByRole('link'), { force: true });
		expect(window.location.hash).not.toBe('#brn-pending-link');
	});

	it('cancels a middle click on a pending anchor [ngbtn-53]', async () => {
		await render(`<a href="#brn-pending-link" brnButton pending>Open</a>`, { imports: [BrnButton] });
		const event = new MouseEvent('auxclick', { bubbles: true, cancelable: true, button: 1 });
		screen.getByRole('link').dispatchEvent(event);
		expect(event.defaultPrevented).toBe(true);
	});

	it('blocks the host click listener of a component using BrnButton as a host directive [ngbtn-54]', async () => {
		@Component({
			selector: 'brn-test-pending-button',
			changeDetection: ChangeDetectionStrategy.OnPush,
			hostDirectives: [{ directive: BrnButton, inputs: ['pending'] }],
			host: { '(click)': 'clicks.set(clicks() + 1)' },
			template: `
				<ng-content />
			`,
		})
		class PendingButton {
			public readonly clicks = signal(0);
		}

		const view = await render(`<brn-test-pending-button pending>Save</brn-test-pending-button>`, {
			imports: [PendingButton],
		});
		const component = view.fixture.debugElement.query(By.directive(PendingButton)).injector.get(PendingButton);
		await userEvent.click(screen.getByRole('button'), { force: true });
		expect(component.clicks()).toBe(0);
	});

	it('does not add hover or press states while pending [ngbtn-55]', async () => {
		const { button } = await setup();
		fireEvent.pointerEnter(button);
		fireEvent.pointerDown(button);
		expect(button).not.toHaveAttribute('data-hover');
		expect(button).not.toHaveAttribute('data-press');
	});

	it('adds the hover state back when pending ends under a resting pointer [ngbtn-56]', async () => {
		const { view, host, button } = await setup();
		await userEvent.hover(button, { force: true });
		expect(button).not.toHaveAttribute('data-hover');

		host.pending.set(false);
		view.fixture.detectChanges();

		expect(button).toHaveAttribute('data-hover', '');
	});

	it('keeps focus-visible while pending [ngbtn-57]', async () => {
		const { view, button } = await setup();
		await userEvent.keyboard('{Shift}');
		button.focus();
		view.fixture.detectChanges();
		expect(button).toHaveAttribute('data-focus-visible', '');
	});

	it('can be set programmatically through the pending input of a host directive [ngbtn-58]', async () => {
		@Component({
			selector: 'brn-test-programmatic-button',
			changeDetection: ChangeDetectionStrategy.OnPush,
			hostDirectives: [{ directive: BrnButton, inputs: ['pending'] }],
			template: `
				<ng-content />
			`,
		})
		class ProgrammaticButton {}

		const { fixture } = await render(ProgrammaticButton);
		const button = fixture.nativeElement as HTMLElement;
		const directive = fixture.debugElement.injector.get(BrnButton);
		expect(button).not.toHaveAttribute('data-pending');

		fixture.componentRef.setInput('pending', true);
		await fixture.whenStable();
		expect(button).toHaveAttribute('data-pending', '');
		expect(directive.isPending()).toBe(true);

		fixture.componentRef.setInput('pending', false);
		await fixture.whenStable();
		expect(button).not.toHaveAttribute('data-pending');
		expect(directive.isPending()).toBe(false);
	});

	it('announces the button name when pending starts and ends while focused [ngbtn-59]', async () => {
		const { view, host, button } = await setup({ pending: false });
		button.focus();

		host.pending.set(true);
		await view.fixture.whenStable();
		await vi.waitFor(() => expect(announcements()).toHaveLength(1));

		const [started] = announcements();
		expect(button.id).not.toBe('');
		expect(started).toHaveAttribute('aria-labelledby', button.id);
		expect(started).toHaveAttribute('role', 'img');
		expect(started).toHaveAccessibleName('Save');

		host.pending.set(false);
		await view.fixture.whenStable();
		await vi.waitFor(() => expect(announcements()).toHaveLength(2));
	});

	it('keeps an existing id when announcing [ngbtn-60]', async () => {
		const view = await render(`<button id="save" brnButton [pending]="pending()">Save</button>`, {
			imports: [BrnButton],
			componentProperties: { pending: signal(false) },
		});
		screen.getByRole('button').focus();
		view.fixture.componentInstance.pending.set(true);
		await view.fixture.whenStable();

		await vi.waitFor(() => expect(announcements()).toHaveLength(1));
		expect(announcements()[0]).toHaveAttribute('aria-labelledby', 'save');
	});

	it('does not announce when the button does not have focus [ngbtn-61]', async () => {
		const { view, host } = await setup({ pending: false });
		screen.getByRole('button', { name: 'Elsewhere' }).focus();

		host.pending.set(true);
		await view.fixture.whenStable();
		await wait(ANNOUNCE_WAIT);

		expect(announcements()).toHaveLength(0);
	});

	it('does not announce the initial pending state [ngbtn-62]', async () => {
		await render(Host, { componentProperties: { pending: signal(true) } });
		await wait(ANNOUNCE_WAIT);
		expect(announcements()).toHaveLength(0);
	});

	it('cancels the click before a listener added earlier on the same element [ngbtn-63]', async () => {
		@Directive()
		class ClickCounter {
			public clicks = 0;

			constructor() {
				inject<ElementRef<HTMLElement>>(ElementRef).nativeElement.addEventListener('click', () => this.clicks++);
			}
		}

		@Component({
			selector: 'brn-test-counted-button',
			changeDetection: ChangeDetectionStrategy.OnPush,
			hostDirectives: [ClickCounter, { directive: BrnButton, inputs: ['pending'] }],
			template: 'Save',
		})
		class PendingButton {
			public readonly counter = inject(ClickCounter);
		}

		const view = await render(`<brn-test-counted-button pending></brn-test-counted-button>`, {
			imports: [PendingButton],
		});
		screen.getByRole('button').click();

		const button = view.fixture.debugElement.query(By.directive(PendingButton));
		expect(button.injector.get(PendingButton).counter.clicks).toBe(0);
	});
});
