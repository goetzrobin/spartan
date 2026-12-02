interface ApiMember {
	readonly name: string;
	readonly type?: string;
	readonly defaultValue?: string;
	readonly description?: string;
}

interface ApiEntry {
	readonly selector?: string;
	readonly exportAs?: string;
	readonly inputs?: readonly ApiMember[];
	readonly outputs?: readonly ApiMember[];
	readonly models?: readonly ApiMember[];
}

export type ComponentApi = Readonly<Record<string, Readonly<Record<string, ApiEntry>> | undefined>>;

function cell(value: string | undefined): string {
	return (value ?? '').replace(/\|/g, '\\|').replace(/\s*\n\s*/g, ' ');
}

function table(title: string, members: readonly ApiMember[] | undefined): string[] {
	if (members === undefined || members.length === 0) return [];
	const rows = members.map(
		(member) =>
			`| ${cell(member.name)} | \`${cell(member.type)}\` | ${cell(member.defaultValue)} | ${cell(member.description)} |`,
	);
	return [`${title}:\n\n| Name | Type | Default | Description |\n| --- | --- | --- | --- |\n${rows.join('\n')}`];
}

export function apiMarkdown(api: ComponentApi | null, docType: string): string | null {
	const entries = api?.[docType];
	if (entries === undefined) return null;
	const sections = Object.entries(entries).map(([name, entry]) =>
		[
			`### ${name}`,
			...(entry.selector ? [`Selector: \`${entry.selector}\``] : []),
			...(entry.exportAs ? [`Export as: \`${entry.exportAs}\``] : []),
			...table('Inputs', entry.inputs),
			...table('Outputs', entry.outputs),
			...table('Models', entry.models),
		].join('\n\n'),
	);
	return sections.length === 0 ? null : sections.join('\n\n');
}
