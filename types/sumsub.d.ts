export {};

export type SumsubSdkInstance = {
    launch: (container: HTMLElement) => void;
    destroy?: () => void;
};

type SumsubBuilder = {
    withConf: (config: Record<string, unknown>) => SumsubBuilder;
    withOptions: (options: Record<string, unknown>) => SumsubBuilder;
    on: (event: string, callback: (payload?: unknown) => void) => SumsubBuilder;
    build: () => SumsubSdkInstance;
};

declare global {
    interface Window {
        snsWebSdk?: {
            init: (
                accessToken: string,
                tokenUpdateCallback?: () => Promise<string> | string,
            ) => SumsubBuilder;
        };
    }
}
