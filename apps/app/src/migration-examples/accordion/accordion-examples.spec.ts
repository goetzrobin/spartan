import { render, screen, waitFor } from '@testing-library/angular';
import '@testing-library/jest-dom/vitest';
import userEvent from '@testing-library/user-event';
import { AccordionParts } from './brain-parts.after';
import { AccordionParts as AccordionParts1x } from './brain-parts.before';

describe('the accordion migration examples', () => {
	it.each([
		['1.x', AccordionParts1x],
		['2.0', AccordionParts],
	])('brain-parts: the %s accordion shows its content', async (_, component) => {
		await render(component);
		await userEvent.click(screen.getByText('One'));
		await waitFor(() => expect(screen.getByText('Details')).toBeVisible());
	});
});
