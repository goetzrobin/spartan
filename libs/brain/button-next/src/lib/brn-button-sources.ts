import type { BrnButtonActiveSources, BrnButtonSourceRegistration } from './model/brn-button-model';

export function brnActiveSources(
	sources: readonly BrnButtonSourceRegistration[],
	partDisabled: boolean,
): BrnButtonActiveSources {
	const kinds = sources.filter((source) => source.active()).map((source) => source.kind);
	return {
		disabled: partDisabled || kinds.includes('disabled'),
		announced: kinds.includes('announced'),
		announcedAndStyled: kinds.includes('announced-and-styled'),
	};
}
