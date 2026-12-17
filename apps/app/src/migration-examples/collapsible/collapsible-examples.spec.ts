import { render, screen, waitFor } from '@testing-library/angular';
import '@testing-library/jest-dom/vitest';
import userEvent from '@testing-library/user-event';
import { CollapsibleParts } from './brain-parts.after';
import { CollapsibleParts as CollapsibleParts1x } from './brain-parts.before';

describe('the collapsible migration examples', () => {
	it.each([
		['1.x', CollapsibleParts1x],
		['2.0', CollapsibleParts],
	])('brain-parts: the %s collapsible shows its content', async (_, component) => {
		await render(component);
		await userEvent.click(screen.getByText('Toggle'));
		await waitFor(() => expect(screen.getByText('Details')).toBeVisible());
	});
});
