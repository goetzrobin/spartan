import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BrnToastImports } from '../index';
import { BrnToastProvider } from './brn-toast-provider';
import { renderToastHost, ToastTestList, useToastClock } from './brn-toast-testing.test';

@Component({
	imports: [BrnToastImports, ToastTestList],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnToastProvider #first="brnToastProvider" data-testid="first">
			<div brnToastViewport><brn-toast-test-list [provider]="first" /></div>
		</div>
		<div brnToastProvider #second="brnToastProvider" data-testid="second">
			<div brnToastViewport><brn-toast-test-list [provider]="second" /></div>
		</div>
	`,
})
class TwoProvidersHost {}

describe('BrnToast add with an existing id', () => {
	beforeEach(() => {
		useToastClock();
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('keeps multiple providers isolated when one provider updates [toast-116]', async () => {
		const fixture = TestBed.createComponent(TwoProvidersHost);
		fixture.autoDetectChanges();
		await fixture.whenStable();
		const element = fixture.nativeElement as HTMLElement;
		const settle = async () => {
			await vi.advanceTimersByTimeAsync(0);
			fixture.detectChanges();
			await fixture.whenStable();
		};
		const providerOf = (testId: string) =>
			fixture.debugElement.query((debug) => debug.attributes['data-testid'] === testId).injector.get(BrnToastProvider);
		const first = providerOf('first');
		const second = providerOf('second');
		const titled = (text: string) =>
			[...element.querySelectorAll('[data-testid="title"]')].filter((title) => title.textContent?.trim() === text)
				.length;
		const firstId = first.add({ title: 'First toast' });
		second.add({ title: 'Second toast' });
		await settle();
		expect(titled('First toast')).toBe(1);
		expect(titled('Second toast')).toBe(1);

		first.update(firstId, { title: 'First toast updated' });
		await settle();
		expect(titled('First toast updated')).toBe(1);
		expect(titled('Second toast updated')).toBe(0);
		expect(titled('Second toast')).toBe(1);
	});

	it('replaces a closing toast when adding again with the same id [toast-117]', async () => {
		const test = await renderToastHost();
		test.provider.add({ id: 'save', title: 'Saving…', timeout: 0 });
		await test.settle();
		expect(test.byTestId('title')).toHaveTextContent('Saving…');
		expect(test.allByTestId('root')).toHaveLength(1);

		test.provider.close('save');
		test.provider.add({ id: 'save', title: 'Saved', timeout: 0 });
		await test.settle();
		expect(test.byTestId('title')).toHaveTextContent('Saved');
		expect(test.allByTestId('root')).toHaveLength(1);
		expect(test.provider.toasts()).toHaveLength(1);
	});

	it('does not call onRemove when replacing an ending toast [toast-118]', async () => {
		const test = await renderToastHost();
		const onRemove = vi.fn();
		test.provider.add({ id: 'save', title: 'Saving…', timeout: 0, onRemove });
		await test.settle();
		expect(test.provider.toasts()).toHaveLength(1);

		test.provider.close('save');
		test.provider.add({ id: 'save', title: 'Saved', timeout: 0 });
		await test.tick(100);
		expect(test.provider.toasts()).toHaveLength(1);
		expect(onRemove).toHaveBeenCalledTimes(0);
	});

	it('calls onRemove once after replacing an ending toast and later removing the replacement [toast-119]', async () => {
		const test = await renderToastHost();
		const onRemove = vi.fn();
		test.provider.add({ id: 'save', title: 'Saving…', timeout: 0, onRemove });
		test.provider.close('save');
		test.provider.add({ id: 'save', title: 'Saved', timeout: 0, onRemove });
		await test.tick(100);
		expect(test.provider.toasts()).toHaveLength(1);
		expect(onRemove).toHaveBeenCalledTimes(0);

		test.provider.close('save');
		await test.tick(100);
		expect(onRemove).toHaveBeenCalledTimes(1);
	});

	it('ignores transitionStatus when upserting an existing toast [toast-120]', async () => {
		const test = await renderToastHost();
		test.provider.add({ id: 'save', title: 'Saving…', timeout: 0 });
		expect(test.provider.toasts()[0]?.content.title).toBe('Saving…');
		expect(test.provider.toasts()[0]?.phase).toBe('starting');

		const upsert = { id: 'save', title: 'Saved', timeout: 0, transitionStatus: 'ending', phase: 'ending' };
		test.provider.add(upsert);
		expect(test.provider.toasts()[0]?.content.title).toBe('Saved');
		expect(test.provider.toasts()[0]?.phase).toBe('starting');
	});

	it('increments updateKey when adding again with the same id [toast-121]', async () => {
		const test = await renderToastHost();
		test.provider.add({ id: 'save', title: 'Draft saved', timeout: 0 });
		expect(test.provider.toasts()[0]?.updateKey).toBe(0);

		test.provider.add({ id: 'save', title: 'Draft saved', timeout: 0 });
		expect(test.provider.toasts()[0]?.updateKey).toBe(1);
	});

	it('preserves limited state when upserting a limited toast [toast-154]', async () => {
		const test = await renderToastHost((host) => {
			host.limit.set(1);
		});
		const rootTitled = (title: string) =>
			test.allByTestId('root').find((root) => root.textContent?.includes(title)) ?? null;
		test.provider.add({ id: 'save', title: 'Saving…', timeout: 0 });
		await test.settle();
		const saving = rootTitled('Saving…');
		expect(saving).not.toHaveAttribute('data-limited');

		test.provider.add({ id: 'other', title: 'Other toast', timeout: 0 });
		await test.settle();
		expect(saving).toHaveAttribute('data-limited');
		expect(rootTitled('Other toast')).not.toHaveAttribute('data-limited');

		test.provider.add({ id: 'save', title: 'Saved', timeout: 0 });
		await test.settle();
		expect(rootTitled('Saved')).toBe(saving);
		expect(saving).toHaveAttribute('data-limited');
		expect(rootTitled('Other toast')).not.toHaveAttribute('data-limited');
	});
});
