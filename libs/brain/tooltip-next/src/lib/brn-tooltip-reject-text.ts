export interface BrnTooltipRootNames {
	readonly root: string;
	readonly content: string;
}

function got(value: unknown): string {
	return typeof value === 'string' ? `the text "${value}"` : 'a value';
}

export function brnRejectTooltipText({ root, content }: BrnTooltipRootNames): (value: '') => '' {
	return (value) => {
		if (value !== '') {
			throw new Error(
				`${root} got ${got(value)}. In 2.0 it is only the root and shows no content of its own. ` +
					`Fix: wrap the trigger in an element with \`${root}\` and write the content in \`${content}\`.`,
			);
		}
		return value;
	};
}
