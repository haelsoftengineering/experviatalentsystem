declare module '*.png' {
  const src: string | { src: string; width: number; height: number };
  export default src;
}
