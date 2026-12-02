import { fetchMarkdown, markdownAPIInfo, markdownCodeBlocks } from './markdown';

const page = `# Popover

Displays rich content in a portal.

## Examples

### Basic

\`\`\`ts
import { Component } from '@angular/core';

@Component({ selector: 'spartan-popover-basic' })
export class PopoverBasic {}
\`\`\`

\`\`\`sh
npx nx g @spartan-ng/cli:ui popover
\`\`\`

## Brain API

### BrnPopoverTrigger

Selector: \`button[brnPopoverTrigger]\`

Inputs:

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| id | \`string\` | '' | The trigger id. |
| side | \`'top' \\| 'bottom'\` | 'bottom' |  |

Outputs:

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| openChange | \`boolean\` |  | Emits on open and close. |

## Helm API

### HlmPopover

Selector: \`hlm-popover\`
`;

describe('markdown pages', () => {
	it('reads fenced examples with the heading above them, skipping one-liners', () => {
		const blocks = markdownCodeBlocks(page);
		expect(blocks).toHaveLength(1);
		expect(blocks[0]).toMatchObject({ title: 'Basic', language: 'typescript' });
		expect(blocks[0].code).toContain('export class PopoverBasic {}');
	});

	it('reads the Brain and Helm API tables', () => {
		const api = markdownAPIInfo(page);
		expect(api.brainAPI).toEqual([
			{
				name: 'BrnPopoverTrigger',
				selector: 'button[brnPopoverTrigger]',
				inputs: [
					{ prop: 'id', type: 'string', default: "''", description: 'The trigger id.' },
					{ prop: 'side', type: "'top' | 'bottom'", default: "'bottom'", description: '' },
				],
				outputs: [{ prop: 'openChange', type: 'boolean', description: 'Emits on open and close.' }],
			},
		]);
		expect(api.helmAPI).toEqual([{ name: 'HlmPopover', selector: 'hlm-popover', inputs: [], outputs: [] }]);
	});

	it('falls back when the site has no markdown page or answers with HTML', async () => {
		const answers = [
			new Response('Not found', { status: 404 }),
			new Response('<!doctype html><html></html>', { status: 200 }),
			new Response(page, { status: 200 }),
		];
		vi.stubGlobal(
			'fetch',
			vi.fn(async () => answers.shift()),
		);
		expect(await fetchMarkdown('https://www.spartan.ng/components/popover')).toBeNull();
		expect(await fetchMarkdown('https://www.spartan.ng/components/popover')).toBeNull();
		expect(await fetchMarkdown('https://www.spartan.ng/components/popover')).toBe(page);
		vi.unstubAllGlobals();
	});
});
