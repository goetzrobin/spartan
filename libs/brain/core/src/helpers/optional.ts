export function brnOptional<Value>(value: Value | null | undefined): Value | undefined {
	return value ?? undefined;
}
