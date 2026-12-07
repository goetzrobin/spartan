import { ChangeDetectionStrategy, Component, input, provideZonelessChangeDetection } from '@angular/core';
import { axe } from '@spartan-ng/brain/testing';
import { render, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { noop } from 'rxjs';
import { BrnSonnerToaster } from './brn-toaster';
import { BrnToastAction } from './directives/brn-toast-action';
import { toast, toastState } from './state';
import type { ToasterProps } from './types';

type ToastFn = (t: typeof toast) => void;

export type ToastTestInputs = {
	callback: ToastFn;
	theme?: ToasterProps['theme'];
	closeButton?: ToasterProps['closeButton'];
};

@Component({
	selector: 'brn-sonner-test',
	imports: [BrnSonnerToaster, BrnToastAction],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-sonner-toaster [theme]="theme()" [closeButton]="closeButton()">
			<ng-template #successIcon>
				<svg
					xmlns="http://www.w3.org/2000/svg"
					width="24"
					height="24"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
					stroke-linecap="round"
					stroke-linejoin="round"
					class="lucide lucide-badge-check"
				>
					<path
						d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"
					/>
					<path d="m9 12 2 2 4-4" />
				</svg>
			</ng-template>
			<ng-template brnToastAction let-action let-toast="toast">
				<button
					data-button
					[attr.data-toast-type]="toast.type"
					[style]="toast.actionButtonStyle"
					(click)="action.onClick($event)"
				>
					{{ action.label }}
				</button>
			</ng-template>
		</brn-sonner-toaster>
		<button data-testid="trigger" (click)="onClick()">Trigger</button>
	`,
})
export class ToasterTestComponent {
	public readonly callback = input.required<ToastTestInputs['callback']>();
	public readonly theme = input<ToasterProps['theme']>('light');
	public readonly closeButton = input<ToasterProps['closeButton']>(false);

	onClick() {
		this.callback()(toast);
	}
}

function sleep(ms: number) {
	return new Promise((resolve) => setTimeout(resolve, ms));
}
async function setup(inputs: ToastTestInputs) {
	const user = userEvent.setup();
	const returned = await render(ToasterTestComponent, {
		providers: [provideZonelessChangeDetection()],
		componentInputs: inputs,
	});
	const trigger = returned.getByTestId('trigger');

	return {
		trigger,
		user,
		...returned,
	};
}

describe('Toaster', () => {
	beforeEach(() => {
		toastState.reset();
	});

	it('should render a toast [toast-16, toast-123]', async () => {
		const { user, trigger, container, getByText } = await setup({
			callback: (toast) => toast('Hello world'),
		});

		await user.click(trigger);
		expect(getByText('Hello world')).toBeVisible();

		const toasts = Array.from(container.querySelectorAll('[data-sonner-toast]'));
		expect(toasts.length).toBe(1);
	});

	it('should render each toast as a list item inside the toaster list [ngtoast-1]', async () => {
		const { user, trigger, container } = await setup({
			callback: (toast) => {
				toast('First toast');
				toast('Second toast');
			},
		});

		await user.click(trigger);

		const list = container.querySelector('[data-sonner-toaster]');
		expect(list).not.toBeNull();
		expect(list).toHaveAttribute('role', 'list');

		const listItems = Array.from(list?.children ?? []);
		expect(listItems).toHaveLength(2);

		for (const listItem of listItems) {
			expect(listItem.tagName).toBe('LI');
			expect(listItem).toHaveAttribute('data-sonner-toast');
			// `role="status"` is not allowed on `li`; regular toasts are announced by the toaster's live region.
			expect(listItem).not.toHaveAttribute('role');
			expect(listItem).not.toHaveAttribute('aria-live');
			// updates re-read the whole toast, not only the changed node
			expect(listItem).toHaveAttribute('aria-atomic', 'true');
		}
	});

	it('should render the polite live region before the first toast [ngtoast-3, ngtoast-46, ngtoast-47]', async () => {
		const { user, trigger, container } = await setup({
			callback: (toast) => toast('Hello world'),
		});

		const region = container.querySelector('section');
		expect(region).toHaveAttribute('aria-live', 'polite');
		expect(region).toHaveAttribute('aria-atomic', 'false');
		expect(container.querySelector('[data-sonner-toast]')).toBeNull();

		await user.click(trigger);

		// the toast is added to the existing region instead of arriving together with it
		expect(container.querySelector('section')).toBe(region);
		expect(region?.querySelector('[data-sonner-toast]')).not.toBeNull();
	});

	it('should announce important toasts assertively [toast-129]', async () => {
		const { user, trigger, container } = await setup({
			callback: (toast) => toast.error('Payment failed', { important: true }),
		});

		await user.click(trigger);

		const listItem = container.querySelector('[data-sonner-toast]');
		expect(listItem).toHaveAttribute('aria-live', 'assertive');
		expect(listItem).toHaveAttribute('aria-atomic', 'true');
	});

	it('should not have accessibility violations [ng-toast-1]', async () => {
		const { user, trigger, container } = await setup({
			callback: (toast) =>
				toast('Saved', {
					description: 'Your changes have been saved',
					action: { label: 'Undo', onClick: noop },
				}),
		});

		await user.click(trigger);
		await waitFor(() => expect(container.querySelector('[data-sonner-toast]')).not.toBeNull());

		expect(await axe(container)).toHaveNoViolations();
	});

	it('should show a toast with custom duration [toast-122, ngtoast-54, ngtoast-82]', async () => {
		const { user, trigger, queryByText } = await setup({
			callback: (toast) => toast('Custom duration', { duration: 300 }),
		});

		expect(queryByText('Custom duration')).toBeNull();

		await user.click(trigger);
		await waitFor(() => expect(queryByText('Custom duration')).not.toBeNull());

		// The 300ms custom duration must be honoured - the toast self-dismisses well within waitFor's
		// 1s budget (a default-lifetime toast would not), so this still asserts the short duration.
		await waitFor(() => expect(queryByText('Custom duration')).toBeNull());
	});

	it('should reset duration on a toast update [toast-17, toast-18, toast-23, toast-25, toast-145, ngtoast-107]', async () => {
		const { user, trigger, getByText, queryByText } = await setup({
			callback: (toast) => {
				const id = toast('Loading', { duration: 2000 });

				setTimeout(() => {
					toast.success('Finished loading!', { id });
				}, 1500);
			},
		});

		await user.click(trigger);
		await waitFor(() => expect(getByText('Loading')).toBeVisible());
		await sleep(1500);
		await waitFor(() => expect(queryByText('Loading')).toBeNull());
		expect(getByText('Finished loading!')).toBeVisible();
		// there would only be ~.5 seconds left on the original toast
		// so we're going to wait .5 seconds to make sure the timer is reset
		await sleep(500);
		expect(getByText('Finished loading!')).toBeVisible();
		// finally we'll wait another 1500ms to make sure the toast closes after 2 seconds
		// since the original toast had a duration of 2 seconds
		await sleep(2000);
		await waitFor(() => expect(queryByText('Finished loading!')).toBeNull());
	});

	it('should allow duration updates on toast update [ngtoast-108]', async () => {
		const { user, trigger, getByText, queryByText } = await setup({
			callback: (toast) => {
				const id = toast('Loading', { duration: 2000 });

				setTimeout(() => {
					toast.success('Finished loading!', { id, duration: 4000 });
				}, 1000);
			},
		});

		await user.click(trigger);
		await waitFor(() => expect(getByText('Loading')).toBeVisible());
		await sleep(1200);
		await waitFor(() => expect(queryByText('Loading')).toBeNull());
		expect(getByText('Finished loading!')).toBeVisible();
		await sleep(2200);
		expect(getByText('Finished loading!')).toBeVisible();
	});

	it('should show correct toast content based on promise state [toast-19, toast-100, toast-130, toast-132]', async () => {
		const { user, trigger, queryByText, getByText } = await setup({
			callback: (toast) =>
				toast.promise<string>(
					() =>
						new Promise((resolve) =>
							setTimeout(() => {
								resolve('Loaded');
							}, 2000),
						),
					{
						loading: 'Loading...',
						success: (data) => data,
						error: 'Error',
					},
				),
		});

		await user.click(trigger);
		await waitFor(() => expect(getByText('Loading...')).toBeVisible());
		// The backing promise resolves at ~2000ms; poll for the swap rather than sleeping the exact
		// same duration (which races the resolve callback). The poll window must outlast the 2s
		// promise, so widen it past waitFor's 1s default.
		await waitFor(() => expect(queryByText('Loading...')).toBeNull(), { timeout: 3000 });
		await waitFor(() => expect(getByText('Loaded')).toBeVisible(), { timeout: 3000 });
	});

	it('should focus the toast when hotkey is pressed [toast-182]', async () => {
		const { user, trigger, getByText } = await setup({
			callback: (toast) => toast('Hello world', { duration: 5000 }),
		});

		await user.click(trigger);
		await waitFor(() => expect(getByText('Hello world')).toBeVisible());

		await user.keyboard('{Alt>}T{/Alt}');
		await waitFor(() => expect(document.activeElement).toBeInstanceOf(HTMLOListElement));
	});

	it('should not immediately close the toast when reset [ng-toast-9]', async () => {
		const { user, trigger, getByText, queryByText } = await setup({
			callback: (toast) => {
				const id = toast('Loading', { duration: 4000 });

				setTimeout(() => {
					toast.success('Finished loading!', { id });
				}, 1000);
			},
		});

		await user.click(trigger);
		await waitFor(() => expect(getByText('Loading')).toBeVisible());
		await sleep(2050);
		await waitFor(() => expect(queryByText('Loading')).toBeNull());
		expect(getByText('Finished loading!')).toBeVisible();
		await sleep(1000);
		expect(getByText('Finished loading!')).toBeVisible();
	});

	it('should render toast with custom class [ng-toast-2]', async () => {
		const { user, trigger, container } = await setup({
			callback: (toast) =>
				toast('Hello world', {
					classes: {
						toast: 'test-class',
					},
				}),
		});

		await user.click(trigger);
		const toast = container.querySelector('[data-sonner-toast]');
		expect(toast).not.toBeNull();
		expect(toast as Element).toHaveClass('test-class');
	});

	it('should render cancel button custom styles [ng-toast-3]', async () => {
		const { user, trigger, container } = await setup({
			callback: (toast) =>
				toast('Hello world', {
					cancel: {
						label: 'Cancel',
					},
					cancelButtonStyle: 'background-color: rgb(254, 226, 226)',
				}),
		});

		await user.click(trigger);
		const cancelButton = container.querySelector('[data-cancel]');
		expect(cancelButton).not.toBeNull();
		expect(cancelButton as Element).toHaveStyle('background-color: rgb(254, 226, 226)');
	});

	it('should render action button custom styles [toast-3, ng-toast-4]', async () => {
		const { user, trigger, container } = await setup({
			callback: (toast) =>
				toast('Hello world', {
					action: {
						label: 'Do something',
						onClick: noop,
					},
					actionButtonStyle: 'background-color: rgb(219, 239, 255)',
				}),
		});

		await user.click(trigger);
		const actionButton = container.querySelector('[data-button]');
		expect(actionButton).not.toBeNull();
		expect(actionButton as Element).toHaveStyle('background-color: rgb(219, 239, 255)');
	});

	it('should reflect toaster dark theme correctly [ng-toast-5]', async () => {
		const { user, trigger, container } = await setup({
			callback: (toast) => toast('Hello world'),
			theme: 'dark',
		});

		await user.click(trigger);
		const toaster = container.querySelector('[data-sonner-toaster]');
		expect(toaster).not.toBeNull();
		expect(toaster as Element).toHaveAttribute('data-theme', 'dark');
	});

	it('should show close button correctly [ng-toast-6]', async () => {
		const { user, trigger, container } = await setup({
			callback: (toast) => toast('Hello world'),
			closeButton: true,
		});

		await user.click(trigger);
		const closeButton = container.querySelector('[data-close-button]');
		expect(closeButton).not.toBeNull();
	});

	it('should not show close button if the toast has closeButton false [ng-toast-6]', async () => {
		const { user, trigger, container } = await setup({
			callback: (toast) => toast('Hello world', { closeButton: false }),
			closeButton: true,
		});

		await user.click(trigger);
		const closeButton = container.querySelector('[data-close-button]');
		expect(closeButton).toBeNull();
	});

	it('should show close button if the toast has closeButton true [ng-toast-6]', async () => {
		const { user, trigger, container } = await setup({
			callback: (toast) => toast('Hello world', { closeButton: true }),
			closeButton: false,
		});

		await user.click(trigger);
		const closeButton = container.querySelector('[data-close-button]');
		expect(closeButton).not.toBeNull();
	});

	it('should render the custom icon when provided [ng-toast-7]', async () => {
		const { user, trigger, container } = await setup({
			callback: (toast) => toast.success('Hello world'),
		});
		await user.click(trigger);
		const icon = container.querySelector('[data-icon]');
		expect(icon).not.toBeNull();
		expect(icon).toContainHTML(
			'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-badge-check"><path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z" /><path d="m9 12 2 2 4-4" /></svg>',
		);
	});

	it('should remove the theme preference listener from the media query list it was added to [ng-toast-8]', async () => {
		const matchMedia = window.matchMedia.bind(window);
		const lists: MediaQueryList[] = [];
		const matchMediaSpy = vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => {
			const list = matchMedia(query);
			vi.spyOn(list, 'addEventListener');
			vi.spyOn(list, 'removeEventListener');
			lists.push(list);
			return list;
		});

		const { fixture } = await setup({ callback: noop });
		await fixture.whenStable();
		fixture.destroy();
		matchMediaSpy.mockRestore();

		const observed = lists.filter((list) => vi.mocked(list.addEventListener).mock.calls.length > 0);
		expect(observed).toHaveLength(1);
		const list = observed[0];
		if (!list) throw new Error('missing observed list');
		const call = vi.mocked(list.addEventListener).mock.calls[0];
		if (!call) throw new Error('missing addEventListener call');
		const [type, listener] = call;
		expect(list.removeEventListener).toHaveBeenCalledWith(type, listener);
	});

	it('should render the custom action when provided [toast-5, toast-7]', async () => {
		const { user, trigger, container } = await setup({
			callback: (toast) =>
				toast.success('Hello world', {
					action: {
						label: 'Action',
						onClick: () => {
							console.log('Action clicked');
						},
					},
				}),
		});
		await user.click(trigger);
		const action = container.querySelector<HTMLButtonElement>('[data-button]');
		expect(action).not.toBeNull();
		expect(action).toContainHTML('Action');
		expect(action?.getAttribute('data-toast-type')).toBe('success');
	});
});
