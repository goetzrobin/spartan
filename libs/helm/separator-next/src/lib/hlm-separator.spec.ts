import { provideBrnSeparatorConfig } from '@spartan-ng/brain/separator-next';
import { render, screen } from '@testing-library/angular';
import { HlmSeparator } from './hlm-separator';

describe('HlmSeparator', () => {
	it('exposes role="separator" [ngsep-1]', async () => {
		await render(`<hlm-separator />`, { imports: [HlmSeparator] });
		expect(screen.getByRole('separator')).toBeTruthy();
		expect(screen.getByRole('separator')).toHaveAttribute('data-slot', 'separator');
	});

	it('defaults to a horizontal orientation [ngsep-2]', async () => {
		await render(`<hlm-separator />`, { imports: [HlmSeparator] });
		const separator = screen.getByRole('separator');
		expect(separator).toHaveAttribute('aria-orientation', 'horizontal');
		expect(separator).toHaveAttribute('data-orientation', 'horizontal');
	});

	it('forwards a vertical orientation to the primitive [ngsep-3]', async () => {
		await render(`<hlm-separator orientation="vertical" />`, { imports: [HlmSeparator] });
		const separator = screen.getByRole('separator');
		expect(separator).toHaveAttribute('aria-orientation', 'vertical');
		expect(separator).toHaveAttribute('data-orientation', 'vertical');
	});

	it('forwards decorative to the primitive and reads the global config', async () => {
		const { container } = await render(
			`<hlm-separator id="a" decorative /><div hlmSeparator id="b"></div><hlm-separator id="c" [decorative]="false" />`,
			{
				imports: [HlmSeparator],
				providers: [provideBrnSeparatorConfig({ decorative: true, orientation: 'vertical' })],
			},
		);
		expect(container.querySelector('#a')).toHaveAttribute('role', 'none');
		expect(container.querySelector('#b')).toHaveAttribute('role', 'none');
		expect(container.querySelector('#b')).toHaveAttribute('data-orientation', 'vertical');
		expect(container.querySelector('#c')).toHaveAttribute('role', 'separator');
		expect(container.querySelector('#c')).toHaveAttribute('aria-orientation', 'vertical');
	});
});
