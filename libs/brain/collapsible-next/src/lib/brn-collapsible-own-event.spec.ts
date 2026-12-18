import { render, screen } from '@testing-library/angular';
import { type BrnCollapsibleChangeDetails, BrnCollapsibleImports } from '../index';

describe('a collapsible change that no browser event caused', () => {
	it.each(['collapsible', 'trigger'])('has an event of its own through toggle() of the %s', async (part) => {
		const events: Event[] = [];
		await render(
			`<div brnCollapsible #collapsible="brnCollapsible" (openChangeDetails)="changed($event)">
				<button brnCollapsibleTrigger #trigger="brnCollapsibleTrigger">Trigger</button>
				<div brnCollapsiblePanel>Panel</div>
			</div>
			<button (click)="${part}.toggle()">outside</button>`,
			{
				imports: [...BrnCollapsibleImports],
				componentProperties: {
					changed: (details: BrnCollapsibleChangeDetails) => {
						events.push(details.event);
					},
				},
			},
		);
		screen.getByText('outside').click();
		expect(events.map((event) => event.type)).toEqual(['brn']);
	});
});
