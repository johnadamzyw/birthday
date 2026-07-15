/**
 * Utility to parse MediaPipe hand landmarks and determine:
 * - Gesture state ('planet' | 'disperse' | 'heart' | 'digit1' | 'digit2' | 'digit3')
 * - Openness percentage (0.0 to 1.0)
 * - Hand roll angle in radians (for rotation sync)
 * - Pinch strength (0.0 to 1.0)
 */

interface Point3D {
  x: number;
  y: number;
  z: number;
}

export interface GestureResult {
  gesture: 'planet' | 'disperse' | 'heart' | 'digit1' | 'digit2' | 'digit3';
  openness: number;
  roll: number;
  pinchStrength: number;
  isDetected: boolean;
}

// Distance helper
function distance3D(p1: Point3D, p2: Point3D): number {
  return Math.sqrt(
    Math.pow(p1.x - p2.x, 2) +
    Math.pow(p1.y - p2.y, 2) +
    Math.pow(p1.z - p2.z, 2)
  );
}

export function detectGesture(landmarks: Point3D[] | undefined): GestureResult {
  if (!landmarks || landmarks.length < 21) {
    return {
      gesture: 'planet',
      openness: 0,
      roll: 0,
      pinchStrength: 0,
      isDetected: false,
    };
  }

  // 1. Calculate hand scale (Wrist to Middle MCP)
  const wrist = landmarks[0];
  const middleMCP = landmarks[9];
  const handScale = distance3D(wrist, middleMCP);

  if (handScale < 0.005) {
    return {
      gesture: 'planet',
      openness: 0,
      roll: 0,
      pinchStrength: 0,
      isDetected: false,
    };
  }

  // 2. Identify finger extensions (tip to wrist vs PIP/MCP to wrist)
  // Tips: Thumb(4), Index(8), Middle(12), Ring(16), Pinky(20)
  // Lower Joints: Thumb(2), Index(6), Middle(10), Ring(14), Pinky(18)
  const indexExt = distance3D(landmarks[8], wrist) > distance3D(landmarks[6], wrist);
  const middleExt = distance3D(landmarks[12], wrist) > distance3D(landmarks[10], wrist);
  const ringExt = distance3D(landmarks[16], wrist) > distance3D(landmarks[14], wrist);
  const pinkyExt = distance3D(landmarks[20], wrist) > distance3D(landmarks[18], wrist);

  // Count extended fingers (excluding thumb for simple digit gestures)
  const extendedCount = 
    (indexExt ? 1 : 0) + 
    (middleExt ? 1 : 0) + 
    (ringExt ? 1 : 0) + 
    (pinkyExt ? 1 : 0);

  // 3. Pinch Strength (Thumb tip 4 to Index tip 8)
  const thumbTip = landmarks[4];
  const indexTip = landmarks[8];
  const pinchDist = distance3D(thumbTip, indexTip) / handScale;
  
  // A pinch is very tight if pinchDist < 0.3. Normal open is > 1.0.
  const pinchStrength = Math.min(Math.max((0.45 - pinchDist) / 0.25, 0), 1);

  // 4. Calculate palm center and openness
  // Palm center: Average of wrist, index MCP, middle MCP, ring MCP, pinky MCP
  const indexMCP = landmarks[5];
  const ringMCP = landmarks[13];
  const pinkyMCP = landmarks[17];
  
  const palmCenter: Point3D = {
    x: (wrist.x + indexMCP.x + middleMCP.x + ringMCP.x + pinkyMCP.x) / 5,
    y: (wrist.y + indexMCP.y + middleMCP.y + ringMCP.y + pinkyMCP.y) / 5,
    z: (wrist.z + indexMCP.z + middleMCP.z + ringMCP.z + pinkyMCP.z) / 5,
  };

  // Average distance of finger tips to palm center, normalized
  const tips = [landmarks[4], landmarks[8], landmarks[12], landmarks[16], landmarks[20]];
  let totalTipDist = 0;
  for (const tip of tips) {
    totalTipDist += distance3D(tip, palmCenter);
  }
  const avgTipDist = totalTipDist / 5;
  const normalizedOpenness = avgTipDist / handScale;

  // Map normalized openness to 0.0 - 1.0
  // Fist is typically ~1.2, fully open is ~2.7+
  const openness = Math.min(Math.max((normalizedOpenness - 1.3) / 1.4, 0), 1);

  // 5. Hand Roll (Z-axis rotation, clockwise/counter-clockwise tilt)
  // Vector from Index MCP (5) to Pinky MCP (17)
  // MediaPipe coordinates: x goes from left to right, y goes from top to bottom
  const dx = pinkyMCP.x - indexMCP.x;
  const dy = -(pinkyMCP.y - indexMCP.y); // invert Y so up is positive
  const roll = Math.atan2(dy, dx);

  // 6. Map to categorical gestures
  let gesture: 'planet' | 'disperse' | 'heart' | 'digit1' | 'digit2' | 'digit3' = 'planet';

  if (pinchStrength > 0.75 || extendedCount === 0) {
    // 3D Heart: Pinching thumb and index, or closing all fingers
    gesture = 'heart';
  } else if (indexExt && !middleExt && !ringExt && !pinkyExt) {
    // Digit 1: Only index extended
    gesture = 'digit1';
  } else if (indexExt && middleExt && !ringExt && !pinkyExt) {
    // Digit 2: Index & Middle extended (peace sign / V)
    gesture = 'digit2';
  } else if (indexExt && middleExt && ringExt && !pinkyExt) {
    // Digit 3: Index, Middle & Ring extended
    gesture = 'digit3';
  } else if (extendedCount >= 3 || openness > 0.6) {
    // If hand is extremely open, disperse
    if (openness > 0.5) {
      gesture = 'disperse';
    } else {
      gesture = 'planet';
    }
  }

  return {
    gesture,
    openness,
    roll,
    pinchStrength,
    isDetected: true,
  };
}
