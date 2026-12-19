import type {CSSResult} from 'lit-element';

declare module '*.css' {
  const styles: CSSResult;
  export default styles;
}

declare module '*.json' {
  const value: unknown;
  export default value;
}

interface Window {
  santaConfig: {
    version: string;
    staticScope: string;
    baseurl: string;
    isDev?: boolean;
  };
  gtag: (...args: unknown[]) => void;
  firebase: unknown;
}
