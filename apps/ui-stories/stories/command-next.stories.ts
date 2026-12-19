import { NgIcon, provideIcons } from '@ng-icons/core';
import * as lucide from '@ng-icons/lucide';
import { type BrnCommand } from '@spartan-ng/brain/command-next';
import { HlmCommandImports } from '@spartan-ng/helm/command-next';
import { argsToTemplate, defineStories, type Story } from '../src/story';

export default defineStories<BrnCommand>({
	title: 'Command Next',
	args: {
		search: '',
	},
	imports: [HlmCommandImports, NgIcon],
	providers: [provideIcons(lucide)],
});

const ITEMS = `
	<hlm-command-list>
		<hlm-command-empty>No results found.</hlm-command-empty>
		<hlm-command-group>
			<hlm-command-group-label>Suggestions</hlm-command-group-label>
			<hlm-command-item value="Calendar"><ng-icon name="lucideCalendar" /> Calendar</hlm-command-item>
			<hlm-command-item value="Search Emoji" disabled><ng-icon name="lucideSmile" /> Search Emoji</hlm-command-item>
			<hlm-command-item value="Calculator"><ng-icon name="lucidePlus" /> Calculator</hlm-command-item>
		</hlm-command-group>
		<hlm-command-separator />
		<hlm-command-group>
			<hlm-command-group-label>Settings</hlm-command-group-label>
			<hlm-command-item value="Profile">
				<ng-icon name="lucideUser" /> Profile <hlm-command-shortcut>⌘P</hlm-command-shortcut>
			</hlm-command-item>
			<hlm-command-item value="Billing">
				<ng-icon name="lucideWallet" /> Billing <hlm-command-shortcut>⌘B</hlm-command-shortcut>
			</hlm-command-item>
			<hlm-command-item value="Settings">
				<ng-icon name="lucideCog" /> Settings <hlm-command-shortcut>⌘S</hlm-command-shortcut>
			</hlm-command-item>
		</hlm-command-group>
	</hlm-command-list>
`;

/** The shadcn command menu: a search input over grouped items, one of them disabled. */
export const Default: Story<BrnCommand> = {
	notes: {
		try: 'Type "ca", press ArrowDown, then Enter. Press Home and End.',
		expect:
			'Typing filters and highlights the first match. ArrowDown skips the disabled Search Emoji. Home and End move the caret, not the highlight.',
	},
	render: ({ ...args }) => ({
		props: args,
		template: `
		<hlm-command class="max-w-md rounded-lg border shadow-md" ${argsToTemplate(args)}>
			<hlm-command-input aria-label="Search commands" placeholder="Type a command or search..." />
			${ITEMS}
		</hlm-command>
		`,
	}),
};

/** The search set from outside: only the items that match "S" show. */
export const BoundSearch: Story<BrnCommand> = {
	args: { search: 'S' },
	notes: {
		try: 'Look at the list before typing.',
		expect: 'The input reads S, and only Search Emoji and Settings show.',
	},
	render: ({ ...args }) => ({
		props: args,
		template: `
		<hlm-command class="max-w-md rounded-lg border shadow-md" ${argsToTemplate(args)}>
			<hlm-command-input aria-label="Search commands" placeholder="Type a command or search..." />
			${ITEMS}
		</hlm-command>
		`,
	}),
};
