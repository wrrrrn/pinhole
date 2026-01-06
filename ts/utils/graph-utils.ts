/**
 * Graph utilities for the Pinhole Photography Assistant
 * Handles drawing reciprocity failure graphs
 */

/**
 * Utility class for drawing and managing graphs in the application
 */
export class GraphUtils {
  /**
   * Draw a reciprocity failure graph for the selected profile
   * @param canvasId - ID of the canvas element to draw on
   * @param correctionFn - The correction function to visualize
   * @param profileName - Name of the profile for the graph title
   */
  static drawReciprocityGraph(
    canvasId: string,
    correctionFn: (seconds: number) => number,
    profileName: string
  ): void {
    const canvas = document.getElementById(canvasId) as HTMLCanvasElement | null;
    if (!canvas || !correctionFn) return;
    
    // Clear any existing labels and explanation
    const container = canvas.parentElement;
    if (!container) return;
    
    const existingElements = container.querySelectorAll('.graph-label, .graph-explanation');
    existingElements.forEach(el => el.remove());
    
    // Create axis title labels
    const xAxisLabel = document.createElement('div');
    xAxisLabel.className = 'graph-label x-axis-title';
    xAxisLabel.textContent = 'Metered Exposure Time';
    container.appendChild(xAxisLabel);
    
    const yAxisLabel = document.createElement('div');
    yAxisLabel.className = 'graph-label y-axis-title';
    yAxisLabel.textContent = 'Adjusted Exposure Time';
    container.appendChild(yAxisLabel);
    
    // Create min/max labels
    const minLabel = document.createElement('div');
    minLabel.className = 'graph-label x-min';
    minLabel.textContent = '1s';
    container.appendChild(minLabel);
    
    const maxLabel = document.createElement('div');
    maxLabel.className = 'graph-label x-max';
    maxLabel.textContent = '100s';
    container.appendChild(maxLabel);
    
    // Make canvas responsive to container size
    const resizeCanvas = (): void => {
      if (canvas && container) {
        canvas.width = container.clientWidth;
        canvas.height = container.clientHeight;
        GraphUtils.drawGraph(canvas, correctionFn, profileName);
      }
    };
    
    // Initial draw and set up resize listener
    setTimeout(resizeCanvas, 0); // Allow DOM to update first
    window.addEventListener('resize', resizeCanvas);
  }
  
  /**
   * Internal method to draw the graph on a canvas
   * @param canvas - The canvas element to draw on
   * @param correctionFn - Function that calculates corrected exposure time
   * @param profileName - Name of the profile for display
   */
  static drawGraph(
    canvas: HTMLCanvasElement,
    correctionFn: (seconds: number) => number,
    profileName: string
  ): void {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Set up graph dimensions with reduced padding
    const padding = 35;
    const graphWidth = canvas.width - (padding * 2);
    const graphHeight = canvas.height - (padding * 2);
    
    // Define data range (log scale)
    const minSeconds = 1;
    const maxSeconds = 100;
    const dataPoints = 100; // More points for smoother curve
    
    // Calculate max adjusted time for y-axis scaling
    let maxAdjusted = 0;
    for (let i = 0; i < dataPoints; i++) {
      const seconds = minSeconds * Math.pow(maxSeconds / minSeconds, i / (dataPoints - 1));
      const adjusted = correctionFn(seconds);
      maxAdjusted = Math.max(maxAdjusted, adjusted);
    }
    
    // Round up to a nice number for the y-axis
    maxAdjusted = Math.ceil(maxAdjusted / 20) * 20;
    
    // Draw grid lines
    ctx.beginPath();
    ctx.strokeStyle = '#ddd';
    ctx.lineWidth = 0.5;
    
    // X grid lines (logarithmic)
    const xTicks = [1, 2, 5, 10, 20, 50, 100];
    xTicks.forEach(seconds => {
      const x = GraphUtils.logScale(seconds, minSeconds, maxSeconds, padding, canvas.width - padding);
      ctx.moveTo(x, padding);
      ctx.lineTo(x, canvas.height - padding);
    });
    
    // Y grid lines
    const yStep = 20; // Fixed step size for cleaner grid
    for (let i = 0; i <= maxAdjusted; i += yStep) {
      const y = GraphUtils.linearScale(i, 0, maxAdjusted, canvas.height - padding, padding);
      ctx.moveTo(padding, y);
      ctx.lineTo(canvas.width - padding, y);
    }
    
    ctx.stroke();
    
    // Draw the no-correction reference line (y = x)
    if (profileName !== "__EMPTY_GRAPH_NO_DATA__") {
      ctx.beginPath();
      ctx.strokeStyle = '#aaa';
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 5]);
      ctx.moveTo(padding, canvas.height - padding);
      const endX = GraphUtils.logScale(maxAdjusted, minSeconds, maxSeconds, padding, canvas.width - padding);
      const endY = GraphUtils.linearScale(maxAdjusted, 0, maxAdjusted, canvas.height - padding, padding);
      ctx.lineTo(Math.min(endX, canvas.width - padding), Math.max(endY, padding));
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Draw axes
    ctx.beginPath();
    ctx.strokeStyle = '#888';
    ctx.lineWidth = 1;
    ctx.moveTo(padding, padding);
    ctx.lineTo(padding, canvas.height - padding);
    ctx.lineTo(canvas.width - padding, canvas.height - padding);
    ctx.stroke();
    
    // Draw the correction curve
    if (profileName !== "__EMPTY_GRAPH_NO_DATA__") {
      ctx.beginPath();
      ctx.strokeStyle = '#e74c3c';
      ctx.lineWidth = 2;

      for (let i = 0; i < dataPoints; i++) {
        const seconds = minSeconds * Math.pow(maxSeconds / minSeconds, i / (dataPoints - 1));
        const adjusted = correctionFn(seconds);

        const x = GraphUtils.logScale(seconds, minSeconds, maxSeconds, padding, canvas.width - padding);
        const y = GraphUtils.linearScale(adjusted, 0, maxAdjusted, canvas.height - padding, padding);

        if (i === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      }

      ctx.stroke();
    }
  }
  
  /**
   * Convert a value to a position on a logarithmic scale
   * @param value - The value to convert
   * @param minValue - Minimum value in the range
   * @param maxValue - Maximum value in the range
   * @param minPos - Minimum position (in pixels)
   * @param maxPos - Maximum position (in pixels)
   * @returns The calculated position value
   */
  static logScale(
    value: number,
    minValue: number,
    maxValue: number,
    minPos: number,
    maxPos: number
  ): number {
    const logMinValue = Math.log(minValue);
    const logMaxValue = Math.log(maxValue);
    const logValue = Math.log(value);
    
    return minPos + (logValue - logMinValue) / (logMaxValue - logMinValue) * (maxPos - minPos);
  }
  
  /**
   * Convert a value to a position on a linear scale
   * @param value - The value to convert
   * @param minValue - Minimum value in the range
   * @param maxValue - Maximum value in the range
   * @param minPos - Minimum position (in pixels)
   * @param maxPos - Maximum position (in pixels)
   * @returns The calculated position value
   */
  static linearScale(
    value: number,
    minValue: number,
    maxValue: number,
    minPos: number,
    maxPos: number
  ): number {
    return minPos + (value - minValue) / (maxValue - minValue) * (maxPos - minPos);
  }
}

// Export as default for backward compatibility with imports in JS files
export default GraphUtils;
