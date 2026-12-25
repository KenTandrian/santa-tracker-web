declare module '*.css' {
  const styles: import('lit-element').CSSResult;
  export default styles;
}

declare module '*.json' {
  const value: unknown;
  export default value;
}

interface FirebaseRemoteConfigValue {
  asBoolean(): boolean;
  asNumber(): number;
  asString(): string;
  getSource(): 'static' | 'default' | 'remote';
}

interface FirebaseRemoteConfig {
  settings: {
    fetchTimeoutMillis: number;
    minimumFetchIntervalMillis: number;
  };
  defaultConfig: Record<string, string | number | boolean>;
  fetchAndActivate(): Promise<boolean>;
  getAll(): Record<string, FirebaseRemoteConfigValue>;
  getBoolean(key: string): boolean;
  getNumber(key: string): number;
  getString(key: string): string;
}

interface Window {
  santaConfig: {
    version: string;
    staticScope: string;
    baseurl: string;
    isDev?: boolean;
  };
  gtag: (...args: unknown[]) => void;
  firebase: {
    remoteConfig(): FirebaseRemoteConfig;
  };
  _check?: () => void;
}

declare function gtag(...args: unknown[]): void;
