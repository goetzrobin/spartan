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
							<brn-toast-title data-testid="title" />
							<brn-toast-description data-testid="description" />
						} @else {
							<brn-toast-title data-testid="title">{{ projected() }}</brn-toast-title>
							<brn-toast-description data-testid="description">{{ projected() }}</brn-toast-description>
						}
					</div>
				}
			</div>
		</div>
	`,
})
class LabelElementsHost {
	public readonly projected = signal<string | null>(null);
}

async function render(projected: string | null = null) {
	const fixture = TestBed.createComponent(LabelElementsHost);
	fixture.componentInstance.projected.set(projected);
	fixture.autoDetectChanges();
	await fixture.whenStable();
	const element = fixture.nativeElement as HTMLElement;
	const providerDebug = fixture.debugElement.children.find(
		(child) => child.attributes['brnToastProvider'] !== undefined,
	);
	if (providerDebug === undefined) throw new Error('label elements host: no provider element');
	const provider = providerDebug.injector.get(BrnToastProvider);
	const settle = async () => {
		await vi.advanceTimersByTimeAsync(0);
		fixture.detectChanges();
		await fixture.whenStable();
	};
	const get = (testId: string): HTMLElement => {
		const found = element.querySelector<HTMLElement>(`[data-testid="${testId}"]`);
		if (found === null) throw new Error(`no element with the test id ${testId}`);
		return found;
	};
	return { provider, settle, get };
}

const cases = [
	{ field: 'title', attribute: 'aria-labelledby' },
	{ field: 'description', attribute: 'aria-describedby' },
] as const;

describe('BrnToast title and description elements', () => {
	beforeEach(() => {
		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame'] });
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	describe.each(cases)('<brn-toast-$field />', ({ field, attribute }) => {
		it(`renders the toast ${field} by default [toast-163]`, async () => {
			const { provider, settle, get } = await render();
			provider.add({ title: 'title', description: 'description', timeout: 0 });
			await settle();

			expect(get(field)).toHaveTextContent(field);
			expect(get(field)).toBeVisible();
			expect(get('root')).toHaveAttribute(attribute, get(field).id);
		});

		it(`renders projected content instead of the toast ${field} [toast-163]`, async () => {
			const { provider, settle, get } = await render('Projected');
			provider.add({ title: 'title', description: 'description', timeout: 0 });
			await settle();

			expect(get(field)).toHaveTextContent('Projected');
			expect(get(field)).not.toHaveTextContent(field);
			expect(get('root')).toHaveAttribute(attribute, get(field).id);
		});

		it('does not render if it has no children [toast-165]', async () => {
			const { provider, settle, get } = await render();
			provider.add({ [field]: undefined, timeout: 0 });
			await settle();

			expect(get('root')).not.toHaveAttribute(attribute);
			expect(get(field)).toHaveAttribute('hidden');
			expect(get(field)).not.toHaveAttribute('id');
			expect(get(field)).not.toBeVisible();
		});

		it(`stops rendering when an update clears the toast ${field} [toast-165]`, async () => {
			const { provider, settle, get } = await render();
			const id = provider.add({ title: 'title', description: 'description', timeout: 0 });
			await settle();
			expect(get('root')).toHaveAttribute(attribute, get(field).id);

			provider.update(id, { [field]: '' });
			await settle();

			expect(get('root')).not.toHaveAttribute(attribute);
			expect(get(field)).toHaveAttribute('hidden');
			expect(get(field)).not.toHaveAttribute('id');
		});
	});
});
