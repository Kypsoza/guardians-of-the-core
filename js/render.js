// Rendu Canvas isométrique minimal : grille circulaire d'emplacements autour du Noyau
// (voir GDD, "Emplacements de Construction Limités"). Les vrais sprites viendront des
// planches générées via les prompts Gemini du GDD ; en attendant, formes géométriques
// dans la même palette (bleu électrique/cyan, accents orange doré).

const TILE_WIDTH = 96;
const TILE_HEIGHT = 48;
const RING_COUNT = 2;
const SLOTS_PER_RING = 6;

function isoToScreen(col, row, centerX, centerY) {
  return {
    x: centerX + (col - row) * (TILE_WIDTH / 2),
    y: centerY + (col + row) * (TILE_HEIGHT / 2),
  };
}

function ringSlotPositions() {
  const positions = [{ col: 0, row: 0 }]; // centre = Noyau
  for (let ring = 1; ring <= RING_COUNT; ring += 1) {
    for (let i = 0; i < SLOTS_PER_RING; i += 1) {
      const angle = (i / SLOTS_PER_RING) * Math.PI * 2;
      positions.push({
        col: Math.round(Math.cos(angle) * ring),
        row: Math.round(Math.sin(angle) * ring),
      });
    }
  }
  return positions;
}

const SLOT_POSITIONS = ringSlotPositions();

function drawDiamond(ctx, x, y, fill, stroke) {
  ctx.beginPath();
  ctx.moveTo(x, y - TILE_HEIGHT / 2);
  ctx.lineTo(x + TILE_WIDTH / 2, y);
  ctx.lineTo(x, y + TILE_HEIGHT / 2);
  ctx.lineTo(x - TILE_WIDTH / 2, y);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.stroke();
}

export function renderScene(canvas, state) {
  const ctx = canvas.getContext('2d');
  const { width, height } = canvas;
  ctx.clearRect(0, 0, width, height);

  // Fond spatial (placeholder — le vrai fond vient du prompt Gemini #10 du GDD).
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#0a1430');
  sky.addColorStop(1, '#0f2a4a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  const centerX = width / 2;
  const centerY = height / 2 - 20;

  for (const { col, row } of SLOT_POSITIONS) {
    const { x, y } = isoToScreen(col, row, centerX, centerY);
    const isCore = col === 0 && row === 0;
    drawDiamond(
      ctx,
      x,
      y,
      isCore ? '#1f4f7a' : 'rgba(45, 120, 170, 0.25)',
      isCore ? '#ffb347' : '#2d78aa'
    );
  }

  // Noyau Toroïdal : anneau pulsant selon l'Instabilité (la lumière comme signal de
  // gameplay, voir GDD Direction Artistique).
  const pulse = 0.5 + 0.5 * Math.sin(Date.now() / 400);
  const instabilityRatio = state.resources.instabilite / 100;
  const coreRadius = 22 + pulse * 3;
  const core = ctx.createRadialGradient(centerX, centerY, 4, centerX, centerY, coreRadius);
  core.addColorStop(0, `rgba(255, ${Math.round(200 - instabilityRatio * 120)}, 80, 0.95)`);
  core.addColorStop(1, 'rgba(60, 200, 255, 0.15)');
  ctx.beginPath();
  ctx.fillStyle = core;
  ctx.arc(centerX, centerY, coreRadius, 0, Math.PI * 2);
  ctx.fill();
}
