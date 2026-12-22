import { type Provider, signal } from '@angular/core';
import { BrnFieldImports } from '@spartan-ng/brain/field-next';
import { render, screen } from '@testing-library/angular';
import { userEvent } from 'vitest/browser';
import { BrnSliderImports, provideBrnSliderConfig } from '../index';
import { thumbInput } from './brn-slider-testing.test';

const imports = [...BrnFieldImports, ...BrnSliderImports];

async function renderInField(thumbs: string, properties: object = {}, providers: Provider[] = []) {
	const validate = vi.fn((_value: unknown) => null);
	const { fixture } = await render(
		`<div brnField validationMode="onBlur" [validate]="validate" data-testid="field">
			<div brnSliderRoot [defaultValue]="[20, 50]">
				<div brnSliderControl>${thumbs}<button type="button">Help</button></div>
			</div>
		</div>
		<button type="button">Outside</button>`,
		{ imports, providers, componentProperties: { validate, ...properties } },
	);
	const settled = async () => {
		fixture.detectChanges();
		await fixture.whenStable();
	};
	const press = async (key: string) => {
		await userEvent.keyboard(key);
		await settled();
	};
	return { validate, press, settled, field: screen.getByTestId('field') };
}

const TWO_THUMBS = '<div brnSliderThumb></div><div brnSliderThumb></div>';
const button = (name: string) => screen.getByRole('button', { name });

describe('BrnSlider focus region', () => {
	it('commits field validation when focus moves from a thumb to an arbitrary Control child [sld-177]', async () => {
		const { validate, press, field } = await renderInField(TWO_THUMBS);
		await press('{Tab}');
		expect(thumbInput(0)).toHaveFocus();
		validate.mockClear();
		await press('{Tab}');
		expect(thumbInput(1)).toHaveFocus();
		expect(validate).not.toHaveBeenCalled();
		await press('{Tab}');
		expect(button('Help')).toHaveFocus();
		expect(validate).toHaveBeenCalledTimes(1);
		expect(field).toHaveAttribute('data-touched');
		expect(field).not.toHaveAttribute('data-focused');
		await press('{Tab}');
		expect(button('Outside')).toHaveFocus();
		expect(validate).toHaveBeenCalledTimes(1);
	});

	it('does not focus or touch the field when only another Control child had the focus', async () => {
		const { validate, settled, field } = await renderInField(TWO_THUMBS);
		button('Help').focus();
		await settled();
		expect(field).not.toHaveAttribute('data-focused');
		button('Outside').focus();
		await settled();
		expect(field).not.toHaveAttribute('data-touched');
		expect(validate).not.toHaveBeenCalled();
	});

	it('keeps the field focused while the slider restores focus-visible', async () => {
		const { validate, press, settled, field } = await renderInField(TWO_THUMBS);
		thumbInput(0).focus({ focusVisible: false } as FocusOptions);
		await settled();
		expect(field).toHaveAttribute('data-focused');
		expect(thumbInput(0).matches(':focus-visible')).toBe(false);
		await press('{ArrowRight}');
		expect(thumbInput(0).matches(':focus-visible')).toBe(true);
		expect(field).toHaveAttribute('data-focused');
		expect(field).not.toHaveAttribute('data-touched');
		expect(validate).not.toHaveBeenCalled();
	});

	it('loses the focus of a removed thumb, and takes a thumb that is added later', async () => {
		const shown = signal(true);
		const { settled, field } = await renderInField(
			'<div brnSliderThumb></div>@if (shown()) {<div brnSliderThumb></div>}',
			{ shown },
		);
		thumbInput(1).focus();
		await settled();
		expect(field).toHaveAttribute('data-focused');
		shown.set(false);
		await settled();
		expect(field).not.toHaveAttribute('data-focused');
		shown.set(true);
		await settled();
		thumbInput(1).focus();
		await settled();
		expect(field).toHaveAttribute('data-focused');
		button('Help').focus();
		await settled();
		expect(field).not.toHaveAttribute('data-focused');
	});

	it('lets go of the focus of a thumb that is removed without a focusout, and touches nothing', async () => {
		const shown = signal(true);
		const { settled, field } = await renderInField(
			'<div brnSliderThumb></div>@if (shown()) {<div brnSliderThumb></div>}',
			{ shown },
		);
		const input = thumbInput(1);
		input.focus();
		await settled();
		input.addEventListener('focusout', (event) => event.stopPropagation());
		shown.set(false);
		await settled();
		expect(field).not.toHaveAttribute('data-focused');
		expect(field).not.toHaveAttribute('data-touched');
	});

	it.each([
		['nothing', 'the thumbs render with the slider', TWO_THUMBS, 0],
		['a missing region', 'no thumb renders with the slider', '', 1],
	])('warns about %s when %s', async (_, _when, thumbs, times) => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		const missing = expect.stringContaining('no focus region is registered');
		await renderInField(thumbs);
		expect(warn.mock.calls.filter(([text]) => missing.asymmetricMatch(text))).toHaveLength(times);
		warn.mockRestore();
	});

	it("takes the whole slider as the control with focusRegion: 'root', as 1.x did", async () => {
		const { validate, press, field } = await renderInField(TWO_THUMBS, {}, [
			provideBrnSliderConfig({ focusRegion: 'root' }),
		]);
		await press('{Tab}');
		validate.mockClear();
		await press('{Tab}');
		await press('{Tab}');
		expect(button('Help')).toHaveFocus();
		expect(field).toHaveAttribute('data-focused');
		expect(field).not.toHaveAttribute('data-touched');
		expect(validate).not.toHaveBeenCalled();
		await press('{Tab}');
		expect(button('Outside')).toHaveFocus();
		expect(field).toHaveAttribute('data-touched');
		expect(validate).toHaveBeenCalledTimes(1);
	});
});
