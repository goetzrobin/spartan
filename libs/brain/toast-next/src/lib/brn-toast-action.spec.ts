import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BrnToastImports } from '../index';
import { BrnToastProvider } from './brn-toast-provider';

@Component({
	imports: [BrnToastImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnToastProvider #provider="brnToastProvider">
			<div brnToastViewport>
				@for (toast of provider.toasts(); track toast.id) {
					<div brnToastRoot [toast]="toast" data-testid="root">
						@if (projected() === null) {
							<brn-toast-action data-testid="action" />
						} @else {
							<brn-toast-action data-testid="action" id="own-id">{{ projected() }}</brn-toast-action>
						}
						<button brnToastAction data-testid="native-action" id="own-native-id">Native</button>
					</div>
				}
			</div>
		</div>
	`,
})
class ActionHost {
	public readonly projected = signal<string | null>(null);
}

async function render(projected: string | null = null) {
	const fixture = TestBed.createComponent(ActionHost);
	fixture.componentInstance.projected.set(projected);
	fixture.autoDetectChanges();
	await fixture.whenStable();
	const element = fixture.nativeElement as HTMLElement;
	const providerDebug = fixture.debugElement.children.find(
		(child) => child.attributes['brnToastProvider'] !== undefined,
	);
	if (providerDebug === undefined) throw new Error('action host: no provider element');
	const provider = providerDebug.injector.get(BrnToastProvider);
	const settle = async () => {
		await vi.advanceTimersByTimeAsync(0);
		fixture.detectChanges();
		await fixture.whenStable();
	};
	const byTestId = (testId: string): HTMLElement => {
		const found = element.querySelector<HTMLElement>(`[data-testid="${testId}"]`);
		if (found === null) throw new Error(`no element with the test id ${testId}`);
		return found;
	};
	return { provider, settle, action: () => byTestId('action'), native: () => byTestId('native-action') };
}

describe('BrnToastAction', () => {
	beforeEach(() => {
		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame'] });
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('performs an action when clicked [toast-2]', async () => {
		const onClick = vi.fn();
		const { provider, settle, action } = await render();
		provider.add({ title: 'title', actionProps: { children: 'action', onClick }, timeout: 0 });
		await settle();
		expect(onClick).not.toHaveBeenCalled();

		action().click();

		expect(onClick).toHaveBeenCalledTimes(1);
	});

	it('forwards actionProps to the button [toast-3]', async () => {
		const { provider, settle, action } = await render();
		provider.add({ title: 'title', actionProps: { id: 'action', children: 'action' }, timeout: 0 });
		await settle();

		expect(action().id).toBe('action');
	});

	it('forwards a disabled actionProps to the button, which then performs no action [toast-3]', async () => {
		const onClick = vi.fn();
		const { provider, settle, action, native } = await render();
		provider.add({ actionProps: { children: 'action', onClick, disabled: true }, timeout: 0 });
		await settle();

		expect(native()).toBeDisabled();
		expect(action()).toHaveAttribute('aria-disabled', 'true');
		expect(action()).toHaveAttribute('tabindex', '-1');
		native().click();
		action().click();
		action().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
		expect(onClick).not.toHaveBeenCalled();
	});

	it('performs the action from a native button and forwards its id [toast-2]', async () => {
		const onClick = vi.fn();
		const { provider, settle, native } = await render();
		provider.add({ actionProps: { id: 'action', children: 'action', onClick }, timeout: 0 });
		await settle();

		expect(native().id).toBe('action');
		expect(native()).toBeVisible();
		native().click();
		expect(onClick).toHaveBeenCalledTimes(1);
	});

	it('performs the action from Enter and Space on the action element, as a button does', async () => {
		const onClick = vi.fn();
		const { provider, settle, action } = await render();
		provider.add({ actionProps: { children: 'action', onClick }, timeout: 0 });
		await settle();
		expect(action()).toHaveAttribute('role', 'button');
		expect(action()).toHaveAttribute('tabindex', '0');

		action().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
		expect(onClick).toHaveBeenCalledTimes(1);
		const space = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true });
		action().dispatchEvent(space);
		expect(space.defaultPrevented).toBe(true);
		expect(onClick).toHaveBeenCalledTimes(1);
		action().dispatchEvent(new KeyboardEvent('keyup', { key: ' ', bubbles: true, cancelable: true }));
		expect(onClick).toHaveBeenCalledTimes(2);
	});

	it('keeps its own id while the toast carries no action id [toast-3]', async () => {
		const { provider, settle, action, native } = await render('Undo');
		provider.add({ actionProps: { children: 'action' }, timeout: 0 });
		await settle();

		expect(action().id).toBe('own-id');
		expect(native().id).toBe('own-native-id');
	});

	it('does not render if it has no children [toast-4]', async () => {
		const { provider, settle, action } = await render();
		provider.add({ actionProps: { children: undefined }, timeout: 0 });
		await settle();

		expect(action()).toHaveAttribute('hidden');
		expect(action()).not.toBeVisible();
	});

	it('hides a native action button whose actionProps children are empty [toast-4]', async () => {
		const { provider, settle, native } = await render();
		provider.add({ actionProps: { children: '' }, timeout: 0 });
		await settle();

		expect(native()).toHaveAttribute('hidden');
		expect(native()).not.toBeVisible();
	});

	it('renders the content of a native action button given its own children [toast-5]', async () => {
		const { provider, settle, native } = await render();
		provider.add({ id: 'test', title: 'title', timeout: 0 });
		await settle();

		expect(native()).toHaveTextContent('Native');
		expect(native()).not.toHaveAttribute('hidden');
		expect(native()).toBeVisible();
	});

	it('does not render a childless action when there is no action content [toast-6]', async () => {
		const { provider, settle, action } = await render();
		provider.add({ id: 'test', title: 'title', timeout: 0 });
		await settle();

		expect(action()).toHaveAttribute('hidden');
		expect(action()).not.toBeVisible();
	});

	it('renders the toast action content through a childless action [toast-7]', async () => {
		const { provider, settle, action } = await render();
		provider.add({ id: 'test', actionProps: { children: 'Undo' }, timeout: 0 });
		await settle();

		expect(action()).toHaveTextContent('Undo');
		expect(action()).toBeVisible();
	});

	it('renders the toast action content instead of projected content [toast-7]', async () => {
		const { provider, settle, action } = await render('Projected');
		const id = provider.add({ id: 'test', timeout: 0 });
		await settle();
		expect(action()).toHaveTextContent('Projected');
		expect(action()).toBeVisible();

		provider.update(id, { actionProps: { children: 'Undo' } });
		await settle();

		expect(action()).toHaveTextContent('Undo');
		expect(action()).not.toHaveTextContent('Projected');
	});
});
