import { screen } from '@testing-library/angular';
import { inputGroup, shown } from './hlm-date-picker-host.test';

async function openAndMeasure(attributes: string) {
	await shown(`<hlm-date-picker ${attributes} defaultOpen style="display: block; width: 360px; margin-left: 24px">
		${inputGroup()}
		<hlm-popover-content *hlmPopoverPortal data-testid="popup" style="width: 200px">a calendar</hlm-popover-content>
	</hlm-date-picker>`);
	const content = await screen.findByTestId('popup');
	const group = screen.getByTestId('group');
	await vi.waitFor(() => {
		expect(content.getBoundingClientRect().top).toBeGreaterThanOrEqual(group.getBoundingClientRect().bottom);
	});
	return { trigger: group.getBoundingClientRect(), pane: content.getBoundingClientRect() };
}

describe('HlmDatePicker popup alignment', () => {
	it('aligns the popup with the start of the trigger [old-dp-1]', async () => {
		const { trigger, pane } = await openAndMeasure('align="start"');
		expect(Math.abs(pane.left - trigger.left)).toBeLessThanOrEqual(1);
	});

	it('aligns the popup with the end of the trigger [old-dp-2]', async () => {
		const { trigger, pane } = await openAndMeasure('align="end"');
		expect(Math.abs(pane.right - trigger.right)).toBeLessThanOrEqual(1);
	});

	it('centers the popup on the trigger by default [old-dp-3]', async () => {
		const { trigger, pane } = await openAndMeasure('');
		const triggerCenter = trigger.left + trigger.width / 2;
		const paneCenter = pane.left + pane.width / 2;
		expect(Math.abs(paneCenter - triggerCenter)).toBeLessThanOrEqual(1);
	});
});
