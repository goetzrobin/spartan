import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { By } from '@angular/platform-browser';
import { render, screen } from '@testing-library/angular';
import { BrnButton } from './brn-button';

@Component({
	imports: [BrnButton],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button [disabled]="disabled()" [focusableWhenDisabled]="focusable()" brnButton>Test</button>
	`,
})
class Host {
	public readonly disabled = signal(false);
	public readonly focusable = signal(false);
}

async function setup(template?: string) {
	const view = template === undefined ? await render(Host) : await render(template, { imports: [BrnButton] });
	const button = view.fixture.debugElement.query(By.directive(BrnButton)).injector.get(BrnButton);
	const source = signal(false);
	return { view, button, source, element: screen.getByRole('button') };
}

describe('BrnButton disabled sources', () => {
	async function withDisabledSource() {
		const setUp = await setup();
		setUp.button.registerDisabledSource(setUp.source);
		await setUp.view.fixture.whenStable();
		return setUp;
	}

	it('disables the button while a registered source is true [ngbtn-30]', async () => {
		const { view, source, element } = await withDisabledSource();
		expect(element).not.toBeDisabled();

		source.set(true);
		await view.fixture.whenStable();
		expect(element).toBeDisabled();
		expect(element).toHaveAttribute('data-disabled', '');

		source.set(false);
		await view.fixture.whenStable();
		expect(element).not.toBeDisabled();
		expect(element).not.toHaveAttribute('data-disabled');
	});

	it('keeps the button disabled by its own input when every source is false [ngbtn-31]', async () => {
		const { view, element } = await withDisabledSource();
		(view.fixture.componentInstance as Host).disabled.set(true);
		await view.fixture.whenStable();
		expect(element).toBeDisabled();
	});

	it('stays disabled while a source is true, whatever the input does [ngbtn-32]', async () => {
		const { view, source, element } = await withDisabledSource();
		const host = view.fixture.componentInstance as Host;
		source.set(true);
		host.disabled.set(true);
		await view.fixture.whenStable();

		host.disabled.set(false);
		await view.fixture.whenStable();
		expect(element).toBeDisabled();

		source.set(false);
		await view.fixture.whenStable();
		expect(element).not.toBeDisabled();
	});

	it('upgrades a focusable-when-disabled button to fully disabled while a source is true [ngbtn-33]', async () => {
		const { view, source, element } = await withDisabledSource();
		const host = view.fixture.componentInstance as Host;
		host.disabled.set(true);
		host.focusable.set(true);
		source.set(true);
		await view.fixture.whenStable();

		expect(element).toBeDisabled();
		expect(element).toHaveAttribute('data-disabled', '');
		expect(element).not.toHaveAttribute('aria-disabled');
	});

	it('stops following a source once it is unregistered [ngbtn-34]', async () => {
		const { view, button, source, element } = await withDisabledSource();
		source.set(true);
		await view.fixture.whenStable();

		button.unregisterDisabledSource(source);
		await view.fixture.whenStable();

		expect(element).not.toBeDisabled();
	});
});

describe('BrnButton aria-disabled sources', () => {
	async function withAriaSource(template = `<button brnButton>Test</button>`) {
		const setUp = await setup(template);
		setUp.button.registerAriaDisabledSource(setUp.source);
		await setUp.view.fixture.whenStable();
		return setUp;
	}

	it('sets aria-disabled while a registered source is true [ngbtn-35]', async () => {
		const { view, source, element } = await withAriaSource();
		expect(element).not.toHaveAttribute('aria-disabled');

		source.set(true);
		await view.fixture.whenStable();
		expect(element).toHaveAttribute('aria-disabled', 'true');

		source.set(false);
		await view.fixture.whenStable();
		expect(element).not.toHaveAttribute('aria-disabled');
	});

	it('leaves the button focusable and without data-disabled [ngbtn-36]', async () => {
		const { view, source, element } = await withAriaSource();
		source.set(true);
		await view.fixture.whenStable();

		element.focus();

		expect(element).not.toBeDisabled();
		expect(element).not.toHaveAttribute('data-disabled');
		expect(element).toHaveFocus();
	});

	it('does not set aria-disabled on a fully disabled native button [ngbtn-37]', async () => {
		const { view, source, element } = await withAriaSource(`<button brnButton disabled>Test</button>`);
		source.set(true);
		await view.fixture.whenStable();

		expect(element).toBeDisabled();
		expect(element).not.toHaveAttribute('aria-disabled');
	});

	it('sets data-disabled too for a source registered as announced-and-styled [ngbtn-38]', async () => {
		const { view, button, element } = await withAriaSource();
		const styled = signal(true);
		button.registerAriaDisabledSource(styled, 'announced-and-styled');
		await view.fixture.whenStable();

		expect(element).toHaveAttribute('aria-disabled', 'true');
		expect(element).toHaveAttribute('data-disabled', '');
		expect(element).not.toBeDisabled();

		button.unregisterAriaDisabledSource(styled);
		await view.fixture.whenStable();

		expect(element).not.toHaveAttribute('aria-disabled');
		expect(element).not.toHaveAttribute('data-disabled');
	});

	it('keeps a disabled source registered with the same signal [ngbtn-39]', async () => {
		const { view, button, source, element } = await withAriaSource();
		button.registerDisabledSource(source);
		source.set(true);
		await view.fixture.whenStable();

		button.unregisterAriaDisabledSource(source);
		await view.fixture.whenStable();

		expect(element).toBeDisabled();
	});

	it('keeps an aria-disabled source when a disabled source with the same signal is unregistered [ngbtn-40]', async () => {
		const { view, button, source, element } = await withAriaSource();
		button.registerDisabledSource(source);
		source.set(true);
		await view.fixture.whenStable();
		expect(element).toBeDisabled();

		button.unregisterDisabledSource(source);
		await view.fixture.whenStable();

		expect(element).not.toBeDisabled();
		expect(element).toHaveAttribute('aria-disabled', 'true');
	});

	it('stops following a source once it is unregistered [ngbtn-41]', async () => {
		const { view, button, source, element } = await withAriaSource();
		source.set(true);
		await view.fixture.whenStable();

		button.unregisterAriaDisabledSource(source);
		await view.fixture.whenStable();

		expect(element).not.toHaveAttribute('aria-disabled');
	});
});
