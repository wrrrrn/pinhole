declare module '../utils/graph-utils' {
  export type CorrectionFunction = (seconds: number) => number;

  export class GraphUtils {
    static drawReciprocityGraph(
      canvasId: string,
      correctionFn: CorrectionFunction,
      profileName: string
    ): void;

    static drawGraph(
      canvas: HTMLCanvasElement,
      correctionFn: CorrectionFunction,
      profileName: string
    ): void;

    static logScale(
      value: number,
      minValue: number,
      maxValue: number,
      minPos: number,
      maxPos: number
    ): number;

    static linearScale(
      value: number,
      minValue: number,
      maxValue: number,
      minPos: number,
      maxPos: number
    ): number;
  }
  
  export default GraphUtils;
}
