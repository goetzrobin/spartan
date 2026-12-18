import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import type { BrnTextareaChangeDetails } from '@spartan-ng/brain/textarea-next';
import { BrnTextarea } from '@spartan-ng/brain/textarea-next';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { HlmTextarea } from './hlm-textarea';

const CLASSES =
	'spartan-textarea placeholder:text-muted-foreground flex field-sizing-content min-h-16 w-full outline-none disabled:cursor-not-allowed disabled:opacity-50';

function textbox(): HTMLTextAreaElement {
	return screen.getByRole<HTMLTextAreaElement>('textbox');
}

@Component({
	selector: 'hlm-textarea-export-host',
	imports: [HlmTextarea],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<textarea hlmTextarea id="message" disabled forceInvalid #message="hlmTextarea"></textarea>
	`,
})
class ExportHost {
	public readonly message = viewChild.required<HlmTextarea>('message');
	public readonly brain = viewChild.required('message', { read: BrnTextarea });
}

describe('HlmTextarea', () => {
	it('carries the styled layer: slot, classes and no state before interaction', async () => {
		await render(`<textarea hlmTextarea></textarea>`, { imports: [HlmTextarea] });
		const textarea = textbox();

		expect(textarea).toHaveAttribute('data-slot', 'textarea');
		expect([...textarea.classList].sort()).toEqual(CLASSES.split(' ').sort());
		expect(textarea.id).toMatch(/^brn-field-control.*-\d+$/);
		expect(textarea).not.toHaveAttribute('aria-invalid');
		expect(textarea).not.toHaveAttribute('data-touched');
		expect(textarea).not.toHaveAttribute('data-dirty');
	});

	it('merges user classes', async () => {
		await render(`<textarea hlmTextarea class="custom-class min-h-32"></textarea>`, { imports: [HlmTextarea] });
		await expect.element(textbox()).toHaveClass('custom-class', 'min-h-32', 'spartan-textarea');
		expect(textbox()).not.toHaveClass('min-h-16');
	});

	it('exposes the members of the BrnTextarea on its host', async () => {
		const { fixture } = await render(ExportHost);
		const { message, brain } = fixture.componentInstance;

		expect(message().control).toBe(brain().control);
		expect(message().controlId()).toBe('message');
		expect(message().labelableId()).toBe('message');
		expect(message().invalid()).toBe(true);
		expect(message().disabled()).toBe(true);
	});

	describe('inputs and outputs of BrnTextarea, bound on hlmTextarea', () => {
		it.each([
			['id', `[id]="'message'"`, 'id', 'message'],
			['name', `[name]="'message-name'"`, 'name', 'message-name'],
			['disabled', `[disabled]="true"`, 'data-disabled', ''],
			['aria-labelledby', `[aria-labelledby]="'label-id'"`, 'aria-labelledby', 'label-id'],
			['aria-describedby', `[aria-describedby]="'help-id'"`, 'aria-describedby', 'help-id'],
			['aria-invalid', `[aria-invalid]="true"`, 'aria-invalid', 'true'],
			['forceInvalid', `[forceInvalid]="true"`, 'data-matches-spartan-invalid', 'true'],
		])('passes %s to the field control', async (_, binding, attribute, value) => {
			const { rerender } = await render(
				`@if (bound) { <textarea hlmTextarea ${binding}></textarea> } @else { <textarea hlmTextarea></textarea> }`,
				{ imports: [HlmTextarea], componentProperties: { bound: false } },
			);
			expect(textbox().getAttribute(attribute)).not.toBe(value);

			await rerender({ componentProperties: { bound: true } });
			expect(textbox()).toHaveAttribute(attribute, value);
		});

		it('disables the textarea through a bound disabled', async () => {
			await render(`<textarea hlmTextarea [disabled]="true"></textarea>`, { imports: [HlmTextarea] });
			expect(textbox()).toBeDisabled();
		});

		it('emits valueChange and valueChangeDetails as the user types', async () => {
			const valueChange = vi.fn<(value: string) => void>();
			const valueChangeDetails = vi.fn<(details: BrnTextareaChangeDetails) => void>();
			await render(
				`<textarea
					hlmTextarea
					(valueChange)="valueChange($event)"
					(valueChangeDetails)="valueChangeDetails($event)"
				></textarea>`,
				{ imports: [HlmTextarea], componentProperties: { valueChange, valueChangeDetails } },
			);

			await userEvent.type(textbox(), 'a{Enter}b');

			expect(valueChange.mock.calls).toEqual([['a'], ['a\n'], ['a\nb']]);
			expect(valueChangeDetails.mock.calls.map(([details]) => details.value)).toEqual(['a', 'a\n', 'a\nb']);
			expect(valueChangeDetails.mock.calls[0]?.[0].reason).toBe('none');
			expect(valueChangeDetails.mock.calls[0]?.[0].event.target).toBe(textbox());
		});
	});
});
