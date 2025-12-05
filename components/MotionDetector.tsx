
export class MotionEngine {
  private prevFrame: Uint8ClampedArray | null = null;
  private width: number;
  private height: number;
  
  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
  }

  detect(currentFrame: Uint8ClampedArray): { intensity: number, x: number, y: number } {
    const length = currentFrame.length;
    
    if (!this.prevFrame) {
      this.prevFrame = new Uint8ClampedArray(currentFrame);
      return { intensity: 0, x: 0.5, y: 0.5 };
    }

    let diffScore = 0;
    let xSum = 0;
    let ySum = 0;
    
    // Width of the motion canvas
    const w = this.width;
    
    // Sample every 4th pixel (RGBA * 4 stride = 16) to speed up
    for (let i = 0; i < length; i += 16) {
      const rDiff = Math.abs(currentFrame[i] - this.prevFrame[i]);
      const gDiff = Math.abs(currentFrame[i + 1] - this.prevFrame[i + 1]);
      const bDiff = Math.abs(currentFrame[i + 2] - this.prevFrame[i + 2]);
      
      // Threshold for pixel change
      if (rDiff + gDiff + bDiff > 100) {
        diffScore++;
        
        // Calculate approximate x,y of this pixel
        // i is byte index. Pixel index = i / 4.
        const pIdx = i / 4;
        const pX = pIdx % w;
        const pY = Math.floor(pIdx / w);

        xSum += pX;
        ySum += pY;
      }
    }

    // Update prev frame
    this.prevFrame.set(currentFrame);

    const count = diffScore;
    // Normalize intensity 0-1 (approximate max coverage)
    const intensity = Math.min(1, count / (this.width * this.height * 0.1)); 

    return { 
      intensity,
      // Return normalized coordinates (0-1), default to center if no motion
      x: count > 0 ? (xSum / count) / this.width : 0.5,
      y: count > 0 ? (ySum / count) / this.height : 0.5
    };
  }
}
