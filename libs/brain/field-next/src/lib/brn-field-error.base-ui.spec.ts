import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { fireEvent, render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { BrnFieldImports } from '../index';

const imports = [...BrnFieldImports];

function change(control: HTMLElement, value: string): void {
	fireEvent.input(control, { target: { value } });
}

function expectHidden(error: HTMLElement): void {
	expect(error).toHaveAttribute('hidden');
	expect(error).not.toBeVisible();
	expect(error.textContent?.trim()).toBe('');
}

function expectShown(error: HTMLElement): void {
	expect(error).not.toHaveAttribute('hidden');
	expect(error).toBeVisible();
}

function withStyle(css: string): HTMLStyleElement {
	const style = document.createElement('style');
	style.textContent = css;
	document.head.append(style);
	return style;
}

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div>
			<button (click)="showError.set(!showError())">Toggle</button>
			<div brnField>
				<input brnFieldControl required />
				<div
					brnFieldError
					class="animation-test-error"
					data-testid="error"
					[match]="showError()"
					(transitionend)="transitionFinished.set(true)"
				>
					Message
				</div>
			</div>
		</div>
	`,
})
class Animated {
	public readonly showError = signal(false);
	public readonly transitionFinished = signal(false);
}

describe('BrnFieldError, Base UI FieldError', () => {
	it('should set aria-describedby on the control automatically [fld-41]', async () => {
		await render(
			`<div brnField invalid>
				<input brnFieldControl />
				<div brnFieldError match>Message</div>
			</div>`,
			{ imports },
		);
		expect(screen.getByText('Message').id).not.toBe('');
		expect(screen.getByRole('textbox')).toHaveAttribute('aria-describedby', screen.getByText('Message').id);
	});

	it('should show error messages by default [fld-42]', async () => {
		await render(
			`<form brnForm>
				<div brnField>
					<input brnFieldControl required />
					<div brnFieldError data-testid="error">Message</div>
				</div>
				<button type="submit">submit</button>
			</form>`,
			{ imports },
		);
		const error = screen.getByTestId('error');
		expectHidden(error);
		const input = screen.getByRole<HTMLInputElement>('textbox');
		fireEvent.focus(input);
		change(input, 'a');
		change(input, '');
		fireEvent.blur(input);
		expectHidden(error);
		fireEvent.click(screen.getByText('submit'));
		expectShown(error);
		expect(error).toHaveTextContent('Message');
	});

	describe('prop: match', () => {
		it('should only render when `match` matches constraint validation [fld-43]', async () => {
			await render(
				`<form brnForm>
					<div brnField>
						<input brnFieldControl required minlength="2" />
						<div brnFieldError match="valueMissing" data-testid="error">Message</div>
					</div>
					<button type="submit">submit</button>
				</form>`,
				{ imports },
			);
			const error = screen.getByTestId('error');
			expectHidden(error);
			fireEvent.click(screen.getByText('submit'));
			expectShown(error);
			expect(error).toHaveTextContent('Message');
			const input = screen.getByRole<HTMLInputElement>('textbox');
			fireEvent.focus(input);
			change(input, 'a');
			expectHidden(error);
			change(input, '');
			expectShown(error);
			expect(error).toHaveTextContent('Message');
		});

		it('should show custom errors [fld-44]', async () => {
			const validate = () => 'error';
			await render(
				`<form brnForm>
					<div brnField [validate]="validate">
						<input brnFieldControl />
						<div brnFieldError match="customError" data-testid="error">Message</div>
					</div>
					<button type="submit">submit</button>
				</form>`,
				{ imports, componentProperties: { validate } },
			);
			const error = screen.getByTestId('error');
			const input = screen.getByRole<HTMLInputElement>('textbox');
			fireEvent.focus(input);
			change(input, 'a');
			fireEvent.blur(input);
			expectHidden(error);
			fireEvent.click(screen.getByText('submit'));
			expectShown(error);
			expect(error).toHaveTextContent('Message');
		});

		it('uses `match={false}` as the default slot for Form errors [fld-45]', async () => {
			await render(
				`<form brnForm [errors]="errors">
					<div brnField name="username">
						<input brnFieldControl value="admin" required minlength="8" pattern="[a-z]+" />
						<div brnFieldError match="valueMissing" data-testid="missing">Username is required.</div>
						<div brnFieldError match="tooShort" data-testid="short">Username must be at least 8 characters.</div>
						<div brnFieldError match="patternMismatch" data-testid="pattern">
							Username can only include lowercase letters.
						</div>
						<div brnFieldError data-testid="default-error" [match]="false"></div>
					</div>
				</form>`,
				{ imports, componentProperties: { errors: { username: 'Username is reserved' } } },
			);
			expectHidden(screen.getByTestId('missing'));
			expectHidden(screen.getByTestId('short'));
			expectHidden(screen.getByTestId('pattern'));
			expectShown(screen.getByTestId('default-error'));
			expect(screen.getByTestId('default-error')).toHaveTextContent('Username is reserved');
		});

		it('uses an omitted `match` as the default slot for Form errors [fld-46]', async () => {
			await render(
				`<form brnForm [errors]="errors">
					<div brnField name="username">
						<input brnFieldControl value="admin" required minlength="8" pattern="[a-z]+" />
						<div brnFieldError match="valueMissing" data-testid="missing">Username is required.</div>
						<div brnFieldError match="tooShort" data-testid="short">Username must be at least 8 characters.</div>
						<div brnFieldError match="patternMismatch" data-testid="pattern">
							Username can only include lowercase letters.
						</div>
						<div brnFieldError data-testid="default-error"></div>
					</div>
				</form>`,
				{ imports, componentProperties: { errors: { username: 'Username is reserved' } } },
			);
			expectHidden(screen.getByTestId('missing'));
			expectHidden(screen.getByTestId('short'));
			expectHidden(screen.getByTestId('pattern'));
			expectShown(screen.getByTestId('default-error'));
			expect(screen.getByTestId('default-error')).toHaveTextContent('Username is reserved');
		});

		it('uses the Field.Control name fallback for Form errors [fld-47]', async () => {
			await render(
				`<form brnForm [errors]="errors">
					<div brnField>
						<input brnFieldControl name="email" />
						<div brnFieldError data-testid="default-error"></div>
					</div>
				</form>`,
				{ imports, componentProperties: { errors: { email: 'Email is already taken' } } },
			);
			const control = screen.getByRole('textbox');
			expect(control).toHaveAttribute('aria-invalid', 'true');
			expectShown(screen.getByTestId('default-error'));
			expect(screen.getByTestId('default-error')).toHaveTextContent('Email is already taken');
			change(control, 'next@example.com');
			expect(control).not.toHaveAttribute('aria-invalid');
			expectHidden(screen.getByTestId('default-error'));
		});

		it('ignores inherited Form error properties [fld-48]', async () => {
			await render(
				`<form brnForm [errors]="errors">
					<div brnField name="constructor">
						<input brnFieldControl />
						<div brnFieldError data-testid="default-error"></div>
					</div>
				</form>`,
				{ imports, componentProperties: { errors: {} } },
			);
			expect(screen.getByRole('textbox')).not.toHaveAttribute('aria-invalid');
			expectHidden(screen.getByTestId('default-error'));
		});

		it('renders Form error arrays as a list [fld-49]', async () => {
			await render(
				`<form brnForm [errors]="errors">
					<div brnField name="username">
						<input brnFieldControl value="admin" />
						<div brnFieldError data-testid="default-error"></div>
					</div>
				</form>`,
				{ imports, componentProperties: { errors: { username: ['Username is reserved', 'Username is too short'] } } },
			);
			expectShown(screen.getByTestId('default-error'));
			const list = screen.getByTestId('default-error').querySelector('ul');
			expect(list).not.toBeNull();
			expect(list?.querySelectorAll('li')).toHaveLength(2);
			expect(screen.getByText('Username is reserved')).not.toBeNull();
			expect(screen.getByText('Username is too short')).not.toBeNull();
		});

		it('renders single-item Form error arrays as text [fld-50]', async () => {
			await render(
				`<form brnForm [errors]="errors">
					<div brnField name="username">
						<input brnFieldControl value="admin" />
						<div brnFieldError data-testid="default-error"></div>
					</div>
				</form>`,
				{ imports, componentProperties: { errors: { username: ['Username is reserved'] } } },
			);
			expectShown(screen.getByTestId('default-error'));
			expect(screen.getByTestId('default-error').querySelector('ul')).toBeNull();
			expect(screen.getByTestId('default-error')).toHaveTextContent('Username is reserved');
		});

		it('renders client validation error arrays as a list [fld-51]', async () => {
			const validate = () => ['First error', 'Second error'];
			await render(
				`<form brnForm>
					<div brnField [validate]="validate">
						<input brnFieldControl />
						<div brnFieldError data-testid="default-error"></div>
					</div>
					<button type="submit">submit</button>
				</form>`,
				{ imports, componentProperties: { validate } },
			);
			fireEvent.click(screen.getByText('submit'));
			expectShown(screen.getByTestId('default-error'));
			const list = screen.getByTestId('default-error').querySelector('ul');
			expect(list).not.toBeNull();
			expect(list?.querySelectorAll('li')).toHaveLength(2);
			expect(screen.getByText('First error')).not.toBeNull();
			expect(screen.getByText('Second error')).not.toBeNull();
		});

		it('does not register an empty error id [fld-52]', async () => {
			await render(
				`<div brnField invalid>
					<input brnFieldControl aria-describedby="external-description" />
					<div brnFieldError id="" data-testid="error">Message</div>
				</div>`,
				{ imports },
			);
			expect(screen.getByRole('textbox')).toHaveAttribute('aria-describedby', 'external-description');
		});

		it('does not register an empty error id while the error shows [fld-52]', async () => {
			await render(
				`<div brnField invalid>
					<input brnFieldControl aria-describedby="external-description" />
					<div brnFieldError match id="" data-testid="error">Message</div>
				</div>`,
				{ imports },
			);
			expectShown(screen.getByTestId('error'));
			expect(screen.getByRole('textbox')).toHaveAttribute('aria-describedby', 'external-description');
		});

		it('ignores empty Form error arrays [fld-53]', async () => {
			await render(
				`<form brnForm [errors]="errors">
					<div brnField name="username">
						<input brnFieldControl value="admin" />
						<div brnFieldError data-testid="default-error"></div>
					</div>
				</form>`,
				{ imports, componentProperties: { errors: { username: [] } } },
			);
			expectHidden(screen.getByTestId('default-error'));
			expect(screen.getByRole('textbox')).not.toHaveAttribute('aria-invalid');
		});

		it('uses `match={false}` as the default slot for client validation errors [fld-54]', async () => {
			await render(
				`<form brnForm>
					<div brnField>
						<input brnFieldControl required />
						<div brnFieldError data-testid="default-error" [match]="false"></div>
					</div>
					<button type="submit">submit</button>
				</form>`,
				{ imports },
			);
			expectHidden(screen.getByTestId('default-error'));
			fireEvent.click(screen.getByText('submit'));
			expectShown(screen.getByTestId('default-error'));
			expect(screen.getByTestId('default-error').textContent?.trim()).not.toBe('');
		});

		it('uses the client validation path for specific matches when Form errors are present [fld-55]', async () => {
			const validate = () => 'Client validation error';
			await render(
				`<form brnForm [errors]="errors">
					<div brnField name="username" [validate]="validate">
						<input brnFieldControl />
						<div brnFieldError data-testid="custom-error" match="customError"></div>
						<div brnFieldError data-testid="default-error"></div>
					</div>
					<button type="submit">submit</button>
				</form>`,
				{ imports, componentProperties: { validate, errors: { username: 'Username is reserved' } } },
			);
			fireEvent.click(screen.getByText('submit'));
			expectShown(screen.getByTestId('custom-error'));
			expect(screen.getByTestId('custom-error')).toHaveTextContent('Client validation error');
			expect(screen.getByTestId('custom-error')).not.toHaveTextContent('Username is reserved');
			expectShown(screen.getByTestId('default-error'));
			expect(screen.getByTestId('default-error')).toHaveTextContent('Username is reserved');
		});

		it('always renders the error message when `match` is true [fld-56]', async () => {
			await render(
				`<div brnField>
					<input brnFieldControl required />
					<div brnFieldError match data-testid="error">Message</div>
				</div>`,
				{ imports },
			);
			expectShown(screen.getByTestId('error'));
			expect(screen.getByText('Message')).not.toBeNull();
		});
	});

	describe('animations', () => {
		const guards = (): HTMLStyleElement[] =>
			Array.from(document.querySelectorAll('style')).filter((style) => style.textContent.includes('transition: none'));
		beforeEach(() => {
			for (const guard of guards()) guard.disabled = true;
		});
		afterEach(() => {
			for (const guard of guards()) guard.disabled = false;
		});

		it('triggers enter animation via data-starting-style when mounting [fld-57]', async () => {
			const style = withStyle(`
				.animation-test-error {
					transition: opacity 1ms;
				}

				.animation-test-error[data-starting-style],
				.animation-test-error[data-ending-style] {
					opacity: 0;
				}
			`);
			try {
				const user = userEvent.setup();
				const view = await render(Animated);
				expectHidden(screen.getByTestId('error'));
				await user.click(screen.getByText('Toggle'));
				await waitFor(() => {
					expect(view.fixture.componentInstance.transitionFinished()).toBe(true);
				});
				expectShown(screen.getByTestId('error'));
				expect(screen.getByTestId('error')).not.toHaveAttribute('data-starting-style');
			} finally {
				style.remove();
			}
		});

		it('applies data-ending-style before unmount [fld-58]', async () => {
			const style = withStyle(`
				@keyframes test-anim {
					to {
						opacity: 0;
					}
				}

				.animation-test-error[data-ending-style] {
					animation: test-anim 1ms;
				}
			`);
			try {
				const view = await render(Animated);
				view.fixture.componentInstance.showError.set(true);
				await view.fixture.whenStable();
				expectShown(screen.getByTestId('error'));
				fireEvent.click(screen.getByText('Toggle'));
				expect(screen.getByTestId('error')).toHaveAttribute('data-ending-style');
				expect(screen.getByTestId('error')).not.toHaveAttribute('hidden');
				await waitFor(() => {
					expect(screen.getByTestId('error')).toHaveAttribute('hidden');
				});
			} finally {
				style.remove();
			}
		});
	});
});
