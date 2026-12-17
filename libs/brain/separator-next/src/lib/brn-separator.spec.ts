import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import { BrnSeparator } from './brn-separator';
import { type BrnSeparatorOrientation, provideBrnSeparatorConfig } from './brn-separator.token';

@Component({
	imports: [BrnSeparator],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSeparator [orientation]="orientation()" [decorative]="decorative()"></div>
	`,
})
class Host {
	public readonly orientation = signal<BrnSeparatorOrientation>('horizontal');
	public readonly decorative = signal(false);
}

describe('BrnSeparator', () => {
	it('renders a div with the `separator` role [sep-1, ngsep-4]', async () => {
		await render(`<div brnSeparator style="height: 1px; width: 10px"></div>`, { imports: [BrnSeparator] });
		expect(screen.getByRole('separator')).toBeVisible();
	});

	it.each(['horizontal', 'vertical'] as const)('sets aria-orientation="%s" [sep-2]', async (orientation) => {
		await render(`<div brnSeparator orientation="${orientation}"></div>`, { imports: [BrnSeparator] });
		expect(screen.getByRole('separator')).toHaveAttribute('aria-orientation', orientation);
	});

	it('should default to horizontal orientation [ngsep-5]', async () => {
		await render(`<div brnSeparator></div>`, { imports: [BrnSeparator] });
		const separator = screen.getByRole('separator');
		expect(separator).toHaveAttribute('aria-orientation', 'horizontal');
		expect(separator).toHaveAttribute('data-orientation', 'horizontal');
	});

	it('should reflect a vertical orientation [ngsep-6]', async () => {
		await render(`<div brnSeparator orientation="vertical"></div>`, { imports: [BrnSeparator] });
		const separator = screen.getByRole('separator');
		expect(separator).toHaveAttribute('aria-orientation', 'vertical');
		expect(separator).toHaveAttribute('data-orientation', 'vertical');
	});

	it('should reflect an explicit horizontal orientation [ngsep-7]', async () => {
		await render(`<div brnSeparator orientation="horizontal"></div>`, { imports: [BrnSeparator] });
		const separator = screen.getByRole('separator');
		expect(separator).toHaveAttribute('aria-orientation', 'horizontal');
		expect(separator).toHaveAttribute('data-orientation', 'horizontal');
	});

	it('should support binding the orientation via property syntax [ngsep-8]', async () => {
		await render(`<div brnSeparator [orientation]="'vertical'"></div>`, { imports: [BrnSeparator] });
		const separator = screen.getByRole('separator');
		expect(separator).toHaveAttribute('aria-orientation', 'vertical');
		expect(separator).toHaveAttribute('data-orientation', 'vertical');
	});

	it('should honour a globally provided orientation [ngsep-9]', async () => {
		await render(`<div brnSeparator></div>`, {
			imports: [BrnSeparator],
			providers: [provideBrnSeparatorConfig({ orientation: 'vertical' })],
		});
		const separator = screen.getByRole('separator');
		expect(separator).toHaveAttribute('aria-orientation', 'vertical');
		expect(separator).toHaveAttribute('data-orientation', 'vertical');
	});

	it('should let an explicit orientation win over the global config [ngsep-10]', async () => {
		await render(`<div brnSeparator orientation="horizontal"></div>`, {
			imports: [BrnSeparator],
			providers: [provideBrnSeparatorConfig({ orientation: 'vertical' })],
		});
		const separator = screen.getByRole('separator');
		expect(separator).toHaveAttribute('aria-orientation', 'horizontal');
		expect(separator).toHaveAttribute('data-orientation', 'horizontal');
	});

	it('should update the orientation attributes when the input changes [ngsep-11]', async () => {
		const fixture = TestBed.createComponent(Host);
		await fixture.whenStable();
		const separator = screen.getByRole('separator');
		expect(separator).toHaveAttribute('aria-orientation', 'horizontal');

		fixture.componentInstance.orientation.set('vertical');
		await fixture.whenStable();

		expect(separator).toHaveAttribute('aria-orientation', 'vertical');
		expect(separator).toHaveAttribute('data-orientation', 'vertical');
	});

	it('a decorative separator has the role none and no aria-orientation [ng-sep-1]', async () => {
		const fixture = TestBed.createComponent(Host);
		fixture.componentInstance.decorative.set(true);
		fixture.componentInstance.orientation.set('vertical');
		await fixture.whenStable();
		const separator: HTMLElement = fixture.nativeElement.querySelector('[brnSeparator]');
		expect(separator).toHaveAttribute('role', 'none');
		expect(separator).not.toHaveAttribute('aria-orientation');
		expect(separator).toHaveAttribute('data-orientation', 'vertical');
		expect(screen.queryByRole('separator')).toBeNull();

		fixture.componentInstance.decorative.set(false);
		await fixture.whenStable();
		expect(separator).toHaveAttribute('role', 'separator');
		expect(separator).toHaveAttribute('aria-orientation', 'vertical');
	});

	it('takes the decorative attribute without a value', async () => {
		const { container } = await render(`<brn-separator decorative />`, { imports: [BrnSeparator] });
		expect(container.querySelector('brn-separator')).toHaveAttribute('role', 'none');
	});

	it('reads the default of decorative from the global config', async () => {
		const { container } = await render(
			`<div brnSeparator id="a"></div><div brnSeparator id="b" [decorative]="false"></div>`,
			{
				imports: [BrnSeparator],
				providers: [provideBrnSeparatorConfig({ decorative: true })],
			},
		);
		expect(container.querySelector('#a')).toHaveAttribute('role', 'none');
		expect(container.querySelector('#a')).toHaveAttribute('data-orientation', 'horizontal');
		expect(container.querySelector('#b')).toHaveAttribute('role', 'separator');
	});
});
