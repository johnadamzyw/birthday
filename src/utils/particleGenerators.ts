/**
 * Utility functions to generate 3D particle positions for different shapes.
 * All positions are returned as flat Float32Arrays [x1, y1, z1, x2, y2, z2, ...]
 */

// Helper to generate a random number with a Gaussian-like distribution
function randomGaussian(min: number, max: number): number {
  let u = 0, v = 0;
  while(u === 0) u = Math.random();
  while(v === 0) v = Math.random();
  let num = Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
  num = num / 10.0 + 0.5; // Translate to 0-1
  if (num > 1 || num < 0) return randomGaussian(min, max); // Resample
  return min + num * (max - min);
}

/**
 * Generate a highly detailed 3D multi-tiered birthday cake.
 * Composed of bottom tier, top tier, cream frosting swirls, strawberries, and a candle with a flame.
 */
export function generateCake(count: number): Float32Array {
  const positions = new Float32Array(count * 3);

  // Divide particles into different parts of the cake
  const bottomTierCount = Math.floor(count * 0.35);
  const topTierCount = Math.floor(count * 0.25);
  const creamSwirlsCount = Math.floor(count * 0.22);
  const toppingsCount = Math.floor(count * 0.12);
  const candleCount = count - bottomTierCount - topTierCount - creamSwirlsCount - toppingsCount;

  let index = 0;

  // 1. Bottom Tier Cylinder (y from -1.1 to -0.4, radius up to 1.6)
  for (let i = 0; i < bottomTierCount; i++) {
    const idx = index * 3;
    const theta = Math.random() * Math.PI * 2;
    // Distribute partly inside (volume) and partly on the surface
    const isSurface = Math.random() > 0.4;
    const r = 1.6 * (isSurface ? (0.96 + Math.random() * 0.04) : Math.sqrt(Math.random()));
    const y = -1.1 + Math.random() * 0.7;

    positions[idx] = r * Math.cos(theta);
    positions[idx + 1] = y;
    positions[idx + 2] = r * Math.sin(theta);
    index++;
  }

  // 2. Top Tier Cylinder (y from -0.4 to 0.3, radius up to 1.1)
  for (let i = 0; i < topTierCount; i++) {
    const idx = index * 3;
    const theta = Math.random() * Math.PI * 2;
    const isSurface = Math.random() > 0.4;
    const r = 1.1 * (isSurface ? (0.96 + Math.random() * 0.04) : Math.sqrt(Math.random()));
    const y = -0.4 + Math.random() * 0.7;

    positions[idx] = r * Math.cos(theta);
    positions[idx + 1] = y;
    positions[idx + 2] = r * Math.sin(theta);
    index++;
  }

  // 3. Cream Frosting Swirls (Decorative rings around the boundaries)
  // We place these at the bottom edge, middle seam, and top edge of the cake
  const swirlsPerRing = Math.floor(creamSwirlsCount / 3);
  
  // Ring 1: Bottom Edge (y = -1.1, radius = 1.65)
  for (let i = 0; i < swirlsPerRing; i++) {
    const idx = index * 3;
    const theta = (i / swirlsPerRing) * Math.PI * 2;
    // Add small wavy peaks to look like piped frosting dollops
    const wave = 0.06 * Math.sin(theta * 16); // 16 star peaks
    const r = 1.66 + wave + (Math.random() * 2 - 1) * 0.03;
    const y = -1.1 + Math.cos(theta * 16) * 0.04;

    positions[idx] = r * Math.cos(theta);
    positions[idx + 1] = y;
    positions[idx + 2] = r * Math.sin(theta);
    index++;
  }

  // Ring 2: Middle Edge (y = -0.4, radius = 1.15)
  for (let i = 0; i < swirlsPerRing; i++) {
    const idx = index * 3;
    const theta = (i / swirlsPerRing) * Math.PI * 2;
    const wave = 0.05 * Math.sin(theta * 12);
    const r = 1.15 + wave + (Math.random() * 2 - 1) * 0.03;
    const y = -0.4 + Math.cos(theta * 12) * 0.04;

    positions[idx] = r * Math.cos(theta);
    positions[idx + 1] = y;
    positions[idx + 2] = r * Math.sin(theta);
    index++;
  }

  // Ring 3: Top Edge Cream (y = 0.3, radius = 1.12)
  const remainingSwirls = creamSwirlsCount - swirlsPerRing * 2;
  for (let i = 0; i < remainingSwirls; i++) {
    const idx = index * 3;
    const theta = (i / remainingSwirls) * Math.PI * 2;
    const wave = 0.04 * Math.sin(theta * 10);
    const r = 1.11 + wave + (Math.random() * 2 - 1) * 0.03;
    const y = 0.3 + Math.cos(theta * 10) * 0.04;

    positions[idx] = r * Math.cos(theta);
    positions[idx + 1] = y;
    positions[idx + 2] = r * Math.sin(theta);
    index++;
  }

  // 4. Strawberry / Toppings (8 cream dots + strawberry on top)
  const strawberriesCount = Math.floor(toppingsCount * 0.6);
  const topCreamCount = toppingsCount - strawberriesCount;

  // Placement of 8 delicious red strawberries around the top surface rim (radius = 0.8, y = 0.32)
  for (let i = 0; i < strawberriesCount; i++) {
    const idx = index * 3;
    // 8 toppings placed symmetrically
    const segment = Math.floor(i / (strawberriesCount / 8));
    const angle = (segment / 8) * Math.PI * 2;
    
    // Each topping is a tiny puff/sphere centered at (r=0.8, y=0.33)
    const tx = 0.8 * Math.cos(angle);
    const tz = 0.8 * Math.sin(angle);
    const ty = 0.34;

    // Distribute in a small organic dome representing the strawberry shape
    const rPhi = Math.random() * Math.PI;
    const rTheta = Math.random() * Math.PI * 2;
    const toppingRadius = 0.12;

    positions[idx] = tx + toppingRadius * Math.sin(rPhi) * Math.cos(rTheta);
    positions[idx + 1] = ty + toppingRadius * Math.cos(rPhi) * 1.3; // slightly taller vertical stretch
    positions[idx + 2] = tz + toppingRadius * Math.sin(rPhi) * Math.sin(rTheta);
    index++;
  }

  // A giant master cherry / strawberry right in the middle surface (or offset near the candle)
  for (let i = 0; i < topCreamCount; i++) {
    const idx = index * 3;
    // Placed slightly offset from the central candle (e.g. radius = 0.45)
    const angle = (i / topCreamCount) * Math.PI * 2;
    const r = 0.45;
    const tx = r * Math.cos(angle);
    const tz = r * Math.sin(angle);
    const ty = 0.32;

    // Create smaller topping spheres
    const rPhi = Math.random() * Math.PI;
    const rTheta = Math.random() * Math.PI * 2;
    const puffRadius = 0.08;

    positions[idx] = tx + puffRadius * Math.sin(rPhi) * Math.cos(rTheta);
    positions[idx + 1] = ty + puffRadius * Math.cos(rPhi);
    positions[idx + 2] = tz + puffRadius * Math.sin(rPhi) * Math.sin(rTheta);
    index++;
  }

  // 5. Candle with flame
  const candleStickCount = Math.floor(candleCount * 0.55);
  const candleFlameCount = candleCount - candleStickCount;

  // Candle stick: slender tube centered at x=0, z=0, y from 0.3 to 1.15
  for (let i = 0; i < candleStickCount; i++) {
    const idx = index * 3;
    const theta = Math.random() * Math.PI * 2;
    const r = 0.08 * Math.sqrt(Math.random());
    const y = 0.3 + Math.random() * 0.85; // y from 0.3 to 1.15

    positions[idx] = r * Math.cos(theta);
    positions[idx + 1] = y;
    positions[idx + 2] = r * Math.sin(theta);
    index++;
  }

  // Candle flame: teardrop shape at the top of the candle (y from 1.15 to 1.6)
  for (let i = 0; i < candleFlameCount; i++) {
    const idx = index * 3;
    const y = 1.15 + Math.random() * 0.45; // 1.15 to 1.60
    
    // Width is wider in the middle of the flame, tapering at bottom and top
    const relativeY = (y - 1.15) / 0.45; // 0 to 1
    const flameWidth = 0.16 * Math.sin(relativeY * Math.PI); // beautiful teardrop taper

    const theta = Math.random() * Math.PI * 2;
    const r = flameWidth * Math.sqrt(Math.random());

    positions[idx] = r * Math.cos(theta);
    positions[idx + 1] = y;
    positions[idx + 2] = r * Math.sin(theta);
    index++;
  }

  // Fill any empty remaining slots (insurance)
  while (index < count) {
    const idx = index * 3;
    positions[idx] = 0;
    positions[idx + 1] = -10; // place far below offscreen
    positions[idx + 2] = 0;
    index++;
  }

  return positions;
}

/**
 * Generate a thick, volumetric, and romantic 3D heart
 * Built from the parametric heart equation and expanded in 3D space
 */
export function generateHeart(count: number, scale: number = 0.16): Float32Array {
  const positions = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    const idx = i * 3;
    
    // Uniform parameter selection
    const t = (Math.random() * 2 - 1) * Math.PI; // -PI to PI
    
    // Heart 2D equations
    const xBase = 16 * Math.pow(Math.sin(t), 3);
    const yBase = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    
    // Apply scales and center the shape vertically (center of mass is ~2.5 on yBase)
    const x = xBase * scale;
    const y = (yBase - 2.5) * scale;
    
    // Thickness in Z: thickest at the center, tapering at the edges and tips
    // We multiply by sin(abs(t)) so it tapers elegantly at the top cleft and bottom tip
    const maxThickness = 1.4;
    const z = (Math.random() * 2 - 1) * maxThickness * Math.sin(Math.abs(t));
    
    // Add small cloud-like dispersion noise for a soft glowing energy feel
    const noise = 0.08;
    positions[idx] = x + (Math.random() * 2 - 1) * noise;
    positions[idx + 1] = y + (Math.random() * 2 - 1) * noise;
    positions[idx + 2] = z + (Math.random() * 2 - 1) * noise;
  }

  return positions;
}

/**
 * Generate a vertical digital serif "1"
 */
export function generateDigit1(count: number): Float32Array {
  const positions = new Float32Array(count * 3);
  
  const hookCount = Math.floor(count * 0.15);
  const baseCount = Math.floor(count * 0.15);
  const stemCount = count - hookCount - baseCount;

  // 1. Stem (vertical column)
  for (let i = 0; i < stemCount; i++) {
    const idx = i * 3;
    const y = (Math.random() * 2 - 1) * 1.6; // from -1.6 to 1.6
    
    positions[idx] = (Math.random() * 2 - 1) * 0.12; // narrow width
    positions[idx + 1] = y;
    positions[idx + 2] = (Math.random() * 2 - 1) * 0.12;
  }

  // 2. Top Hook
  for (let i = 0; i < hookCount; i++) {
    const idx = (stemCount + i) * 3;
    const t = Math.random(); // 0 to 1
    const y = 1.0 + t * 0.6; // 1.0 to 1.6
    const x = -t * 0.5;      // hooks to the left
    
    positions[idx] = x + (Math.random() * 2 - 1) * 0.08;
    positions[idx + 1] = y + (Math.random() * 2 - 1) * 0.05;
    positions[idx + 2] = (Math.random() * 2 - 1) * 0.1;
  }

  // 3. Bottom horizontal serif base
  for (let i = 0; i < baseCount; i++) {
    const idx = (stemCount + hookCount + i) * 3;
    const x = (Math.random() * 2 - 1) * 0.75; // wider base
    const y = -1.6;
    
    positions[idx] = x;
    positions[idx + 1] = y + (Math.random() * 2 - 1) * 0.08;
    positions[idx + 2] = (Math.random() * 2 - 1) * 0.15;
  }

  return positions;
}

/**
 * Generate an elegant digital "2"
 * Composed of top arch, diagonal stem, and flat base
 */
export function generateDigit2(count: number): Float32Array {
  const positions = new Float32Array(count * 3);
  
  const archCount = Math.floor(count * 0.45);
  const baseCount = Math.floor(count * 0.25);
  const diagCount = count - archCount - baseCount;

  // 1. Top Arch (semi-circle going from left to right)
  for (let i = 0; i < archCount; i++) {
    const idx = i * 3;
    
    // We want the arch to curve from left-middle around the top to right-middle
    // Angle from PI (left) down to -0.2 * PI (bottom right)
    const theta = Math.PI - (Math.random() * Math.PI * 1.2);
    const radius = 0.65;
    const centerX = 0.0;
    const centerY = 0.7;

    positions[idx] = centerX + Math.cos(theta) * radius + (Math.random() * 2 - 1) * 0.08;
    positions[idx + 1] = centerY + Math.sin(theta) * radius + (Math.random() * 2 - 1) * 0.08;
    positions[idx + 2] = (Math.random() * 2 - 1) * 0.12;
  }

  // 2. Diagonal line running from right-middle (0.65, 0.7) to bottom-left (-0.65, -1.5)
  for (let i = 0; i < diagCount; i++) {
    const idx = (archCount + i) * 3;
    const t = Math.random(); // 0 to 1
    
    const startX = 0.55;
    const startY = 0.5;
    const endX = -0.6;
    const endY = -1.4;

    positions[idx] = startX * (1 - t) + endX * t + (Math.random() * 2 - 1) * 0.08;
    positions[idx + 1] = startY * (1 - t) + endY * t + (Math.random() * 2 - 1) * 0.08;
    positions[idx + 2] = (Math.random() * 2 - 1) * 0.12;
  }

  // 3. Flat bottom base
  for (let i = 0; i < baseCount; i++) {
    const idx = (archCount + diagCount + i) * 3;
    const x = (Math.random() * 2 - 1) * 0.65; // base width
    const y = -1.4;

    positions[idx] = x;
    positions[idx + 1] = y + (Math.random() * 2 - 1) * 0.08;
    positions[idx + 2] = (Math.random() * 2 - 1) * 0.15;
  }

  return positions;
}

/**
 * Generate a digital "3"
 * Composed of top loop and bottom loop connected in the center
 */
export function generateDigit3(count: number): Float32Array {
  const positions = new Float32Array(count * 3);
  
  const topCount = Math.floor(count * 0.45);
  const bottomCount = count - topCount;

  // 1. Top Loop
  for (let i = 0; i < topCount; i++) {
    const idx = i * 3;
    
    // Top circle segment open on the left: from -0.25 * PI to 1.2 * PI
    const theta = -0.25 * Math.PI + Math.random() * Math.PI * 1.45;
    const radius = 0.6;
    const centerX = -0.05;
    const centerY = 0.5;

    positions[idx] = centerX + Math.cos(theta) * radius + (Math.random() * 2 - 1) * 0.08;
    positions[idx + 1] = centerY + Math.sin(theta) * radius + (Math.random() * 2 - 1) * 0.08;
    positions[idx + 2] = (Math.random() * 2 - 1) * 0.12;
  }

  // 2. Bottom Loop
  for (let i = 0; i < bottomCount; i++) {
    const idx = (topCount + i) * 3;
    
    // Bottom circle segment open on the left: from -1.2 * PI to 0.25 * PI
    const theta = -1.2 * Math.PI + Math.random() * Math.PI * 1.45;
    const radius = 0.7;
    const centerX = -0.05;
    const centerY = -0.6;

    positions[idx] = centerX + Math.cos(theta) * radius + (Math.random() * 2 - 1) * 0.08;
    positions[idx + 1] = centerY + Math.sin(theta) * radius + (Math.random() * 2 - 1) * 0.08;
    positions[idx + 2] = (Math.random() * 2 - 1) * 0.12;
  }

  return positions;
}
