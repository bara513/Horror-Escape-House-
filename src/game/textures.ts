import * as THREE from 'three';

export interface ManorTextures {
  woodFloorMap: THREE.CanvasTexture;
  woodFloorBump: THREE.CanvasTexture;
  wallpaperMap: THREE.CanvasTexture;
  wallpaperBump: THREE.CanvasTexture;
  ceilingMap: THREE.CanvasTexture;
  carpetMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function configureTexture(
  tex: THREE.CanvasTexture,
  isColor: boolean,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createManorTextures(maxAnisotropy: number): ManorTextures {
  // 1. Aged Dark Oak Floorboards + Bump
  const [floorCanvas, fCtx] = makeCanvas(512, 512);
  const [floorBumpCanvas, fbCtx] = makeCanvas(512, 512);

  fCtx.fillStyle = '#332216';
  fCtx.fillRect(0, 0, 512, 512);
  fbCtx.fillStyle = '#808080';
  fbCtx.fillRect(0, 0, 512, 512);

  const plankRows = 8;
  const plankH = 512 / plankRows;
  for (let r = 0; r < plankRows; r++) {
    const y = r * plankH;
    const toneOffset = ((r * 37) % 24) - 12;
    const baseR = 54 + toneOffset;
    const baseG = 36 + Math.floor(toneOffset * 0.7);
    const baseB = 23 + Math.floor(toneOffset * 0.4);
    fCtx.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
    fCtx.fillRect(0, y + 2, 512, plankH - 4);

    // Subtle wood grain streaks
    for (let g = 0; g < 18; g++) {
      const gy = y + 4 + ((g * 19 + r * 7) % (plankH - 8));
      fCtx.fillStyle = g % 2 === 0 ? 'rgba(20,10,5,0.22)' : 'rgba(90,62,38,0.14)';
      fCtx.fillRect(0, gy, 512, 2);
      fbCtx.fillStyle = g % 2 === 0 ? '#727272' : '#8d8d8d';
      fbCtx.fillRect(0, gy, 512, 2);
    }

    // Plank seam
    fCtx.fillStyle = '#120b06';
    fCtx.fillRect(0, y, 512, 3);
    fbCtx.fillStyle = '#181818';
    fbCtx.fillRect(0, y, 512, 3);

    // Vertical joint staggered
    const jointX = ((r * 173 + 90) % 440) + 36;
    fCtx.fillRect(jointX, y, 3, plankH);
    fbCtx.fillRect(jointX, y, 3, plankH);
  }

  // 2. Peeling Victorian Wallpaper + Bump
  const [wallCanvas, wCtx] = makeCanvas(512, 512);
  const [wallBumpCanvas, wbCtx] = makeCanvas(512, 512);

  wCtx.fillStyle = '#38342b';
  wCtx.fillRect(0, 0, 512, 512);
  wbCtx.fillStyle = '#808080';
  wbCtx.fillRect(0, 0, 512, 512);

  // Vertical damask stripes
  for (let x = 0; x < 512; x += 64) {
    wCtx.fillStyle = '#2d2922';
    wCtx.fillRect(x, 0, 26, 512);
    wCtx.fillStyle = '#413b2f';
    wCtx.fillRect(x + 28, 0, 6, 512);
    wbCtx.fillStyle = '#8e8e8e';
    wbCtx.fillRect(x + 28, 0, 6, 512);
  }

  // Wainscoting wooden lower panel (bottom 30%)
  wCtx.fillStyle = '#241810';
  wCtx.fillRect(0, 355, 512, 157);
  wCtx.fillStyle = '#3a2719';
  wCtx.fillRect(0, 352, 512, 10);
  wbCtx.fillStyle = '#b0b0b0';
  wbCtx.fillRect(0, 352, 512, 10);

  for (let x = 16; x < 512; x += 128) {
    wCtx.strokeStyle = '#140c07';
    wCtx.lineWidth = 4;
    wCtx.strokeRect(x, 374, 96, 118);
    wbCtx.strokeStyle = '#505050';
    wbCtx.lineWidth = 4;
    wbCtx.strokeRect(x, 374, 96, 118);
  }

  // Grime & water stain patches near top/bottom
  for (let i = 0; i < 14; i++) {
    const sx = (i * 97) % 512;
    const sy = (i * 53) % 340;
    const rad = 28 + (i % 4) * 18;
    const grad = wCtx.createRadialGradient(sx, sy, 2, sx, sy, rad);
    grad.addColorStop(0, 'rgba(18, 16, 13, 0.36)');
    grad.addColorStop(1, 'rgba(18, 16, 13, 0)');
    wCtx.fillStyle = grad;
    wCtx.beginPath();
    wCtx.arc(sx, sy, rad, 0, Math.PI * 2);
    wCtx.fill();
  }

  // 3. Stained Ceiling Plaster
  const [ceilCanvas, cCtx] = makeCanvas(256, 256);
  cCtx.fillStyle = '#211f1d';
  cCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 32; i++) {
    cCtx.fillStyle = i % 2 === 0 ? 'rgba(10,9,8,0.22)' : 'rgba(55,48,42,0.12)';
    cCtx.fillRect((i * 41) % 240, (i * 73) % 240, 38, 22);
  }

  // 4. Hallway Runner Carpet
  const [carpCanvas, rpCtx] = makeCanvas(256, 256);
  rpCtx.fillStyle = '#4a181c';
  rpCtx.fillRect(0, 0, 256, 256);
  rpCtx.fillStyle = '#735028';
  rpCtx.fillRect(10, 0, 12, 256);
  rpCtx.fillRect(234, 0, 12, 256);
  rpCtx.fillStyle = '#2b0d10';
  for (let y = 0; y < 256; y += 32) {
    rpCtx.fillRect(36, y + 8, 184, 4);
  }

  // 5. Soft Radial Contact Shadow
  const [shadowCanvas, sCtx] = makeCanvas(128, 128);
  const sGrad = sCtx.createRadialGradient(64, 64, 6, 64, 64, 60);
  sGrad.addColorStop(0, 'rgba(0, 0, 0, 0.75)');
  sGrad.addColorStop(0.6, 'rgba(0, 0, 0, 0.3)');
  sGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  sCtx.fillStyle = sGrad;
  sCtx.fillRect(0, 0, 128, 128);

  const woodFloorMap = configureTexture(
    new THREE.CanvasTexture(floorCanvas),
    true,
    8,
    8,
    maxAnisotropy,
  );
  const woodFloorBump = configureTexture(
    new THREE.CanvasTexture(floorBumpCanvas),
    false,
    8,
    8,
    maxAnisotropy,
  );
  const wallpaperMap = configureTexture(
    new THREE.CanvasTexture(wallCanvas),
    true,
    2,
    1,
    maxAnisotropy,
  );
  const wallpaperBump = configureTexture(
    new THREE.CanvasTexture(wallBumpCanvas),
    false,
    2,
    1,
    maxAnisotropy,
  );
  const ceilingMap = configureTexture(
    new THREE.CanvasTexture(ceilCanvas),
    true,
    6,
    6,
    maxAnisotropy,
  );
  const carpetMap = configureTexture(
    new THREE.CanvasTexture(carpCanvas),
    true,
    1,
    6,
    maxAnisotropy,
  );
  const contactShadowMap = new THREE.CanvasTexture(shadowCanvas);
  contactShadowMap.colorSpace = THREE.SRGBColorSpace;
  contactShadowMap.needsUpdate = true;

  return {
    woodFloorMap,
    woodFloorBump,
    wallpaperMap,
    wallpaperBump,
    ceilingMap,
    carpetMap,
    contactShadowMap,
    dispose: () => {
      woodFloorMap.dispose();
      woodFloorBump.dispose();
      wallpaperMap.dispose();
      wallpaperBump.dispose();
      ceilingMap.dispose();
      carpetMap.dispose();
      contactShadowMap.dispose();
    },
  };
}
