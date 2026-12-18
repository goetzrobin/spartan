import { render, screen } from '@testing-library/angular';
import { BrnAccordionImports } from '../index';

interface Details {
	readonly event: Event;
}

async function eventsOf(request: string): Promise<{ item: Event[]; accordion: Event[] }> {
	const item: Event[] = [];
	const accordion: Event[] = [];
	await render(
		`<div brnAccordion multiple #accordion="brnAccordion" (valueChangeDetails)="accordionChanged($event)">
			<div brnAccordionItem value="one" #item="brnAccordionItem" (openChangeDetails)="itemChanged($event)">
				<button brnAccordionTrigger #trigger="brnAccordionTrigger">One</button>
				<div brnAccordionPanel>One</div>
			</div>
		</div>
		<button (click)="${request}">outside</button>`,
		{
			imports: [...BrnAccordionImports],
			componentProperties: {
				itemChanged: ({ event }: Details) => {
					item.push(event);
				},
				accordionChanged: ({ event }: Details) => {
					accordion.push(event);
				},
			},
		},
	);
	screen.getByText('outside').click();
	return { item, accordion };
}

describe('an accordion change that no browser event caused', () => {
	it.each(['item.toggle()', 'trigger.toggle()'])(
		'has one event for the item and the accordion in %s',
		async (request) => {
			const { item, accordion } = await eventsOf(request);
			expect(item.map((event) => event.type)).toEqual(['brn']);
			expect(accordion).toHaveLength(1);
			expect(accordion[0]).toBe(item[0]);
		},
	);

	it('has an event of its own in openAll()', async () => {
		const { accordion } = await eventsOf('accordion.openAll()');
		expect(accordion.map((event) => event.type)).toEqual(['brn']);
	});
});
