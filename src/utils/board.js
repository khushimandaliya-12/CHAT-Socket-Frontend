// Doodle ane "Draw together" banne na sarkha rang / pen, ane saheli board dorvani rit
export const COLORS = ['#111827', '#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#a855f7', '#ec4899', '#ffffff'];
export const SIZES = [3, 6, 12];

// Saheli board hammesha 1000 x 1000 ganay (backend utils/together.js jetlu j), screen game tevdi hoy.
// Etle phone ma dorelu laptop par pan e j jagya e dekhay.
export const BOARD_SIZE = 1000;
const PEN_SCALE = 3.4; // SIZES -> board par line ni jadai

// Line no bhag doro: "from" number na bindu thi chhelle sudhi. points = [x, y, x, y ...]
export function drawStroke(ctx, { color, size, points }, from = 0) {
  const start = Math.max(from - 1, 0) * 2; // agal na bindu sathe jodo, vachche khali jagya na rahe
  ctx.strokeStyle = color;
  ctx.lineWidth = size * PEN_SCALE;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(points[start], points[start + 1]);
  for (let i = start; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
  ctx.stroke();
}

// Aakhu board navethi (undo, clear, refresh pachhi)
export function paintBoard(ctx, strokes) {
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, BOARD_SIZE, BOARD_SIZE);
  for (const stroke of strokes) drawStroke(ctx, stroke);
}

// Navo tukdo umero. Line pehli vaar aavi hoy to navi bane. Pachhu: { stroke, from } (drawStroke mate)
export function addPart(strokes, { id, by, color, size, points }) {
  let stroke = strokes.get(id);
  if (!stroke) {
    stroke = { id, by, color, size, points: [] };
    strokes.set(id, stroke);
  }
  const from = stroke.points.length / 2;
  stroke.points.push(...points);
  return { stroke, from };
}
