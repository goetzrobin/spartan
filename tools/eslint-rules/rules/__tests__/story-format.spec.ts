import { RULE_NAME, rule } from '../story-format';
import { run } from './tester';

const file = (story: string) => ({
	filename: 'apps/ui-stories/stories/popover.stories.ts',
	code: `export default defineStories({ title: 'Popover', component: X, render: () => ({ template: '' }) });
${story}`,
});

run(RULE_NAME, rule, {
	valid: [
		file(`export const Default: Story = { render: () => ({ template: '' }) };`),
		file(`export const Default: Story = {
			notes: { try: 'Press the trigger.', expect: \`It opens.\` },
			render: () => ({ template: '' }),
		};`),
	],
	invalid: [
		{
			...file(`export const Default: Story = { notes: { try: 'Press it.' }, render: () => ({ template: '' }) };`),
			errors: [{ messageId: 'notesShape' }],
		},
		{
			...file(`export const Default: Story = {
				notes: { try: 'Press it.', expect: 'Opens.', why: 'x' },
				render: () => ({ template: '' }),
			};`),
			errors: [{ messageId: 'notesShape' }],
		},
		{
			...file(
				`export const Default: Story = { notes: { try: TRY, expect: \`\${x}\` }, render: () => ({ template: '' }) };`,
			),
			errors: [{ messageId: 'notesShape' }],
		},
		{
			...file(`export const Default: Story = { notes: NOTES, render: () => ({ template: '' }) };`),
			errors: [{ messageId: 'notesShape' }],
		},
	],
});
