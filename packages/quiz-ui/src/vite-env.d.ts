/// <reference types="vite/client" />

// SVG imports return a URL string when imported
declare module '*.svg' {
  const content: string;
  export default content;
}
