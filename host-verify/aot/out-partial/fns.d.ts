export declare const MARK = ' ~hlm';
export declare function fixed(classes: string): string;
export declare const arrow: (classes: string) => string;
export declare function twoLines(classes: string): string;
export declare function tpl(classes: string): string;
export declare function list(...classes: string[]): string;
export declare function listConcat(a: string, b?: string, c?: string): string;
export declare function typed<T extends string>(classes: T): string;
