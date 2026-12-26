import { useCallback, useEffect, useRef, useState } from 'react';
import socket from '../services/socket';
import { BOARD_SIZE, addPart, drawStroke, paintBoard } from '../utils/board';

// ======================================================================
//  Saheli board. Mari line turant mara board par, ane dar 50ms e nano tukdo server ne.
//  Samne vala na tukda aave tem dorata jay, etle emni aangli chalti dekhay.
//  board = server nu chitra { epoch, strokes }. Navu chitra aave to component key thi navu bane.
// ======================================================================
const SEND_MS = 50;
const MIN_MOVE = 2; // aatla thi ochhu khase to navu bindu nahi (data ochho)

const clamp = (n) => Math.round(Math.max(0, Math.min(BOARD_SIZE, n)));

export default function useSharedBoard({ board, me, color, size, disabled, onFull, onCleared }) {
  const canvasRef = useRef(null);
  const strokes = useRef(new Map());
  const epoch = useRef(board.epoch); // clear pehla ni line clear pachhi na aave (server sathe sarkhavay)
  const line = useRef(null); // atyare doraati mari line { id, color, size, pointerId, last, unsent }
  const sendTimer = useRef(null);
  const hover = useRef(null); // dorya vagar mouse kya che
  const [peerPoint, setPeerPoint] = useState(null); // samne vala ni aangli { x, y, color }
  const [empty, setEmpty] = useState(!board.strokes.length);
  const [canUndo, setCanUndo] = useState(false);
  const handlers = useRef({});
  handlers.current = { onFull, onCleared };

  const ctx = () => canvasRef.current.getContext('2d');
  const lastMine = useCallback(() => [...strokes.current.values()].filter((s) => s.by === me).pop(), [me]);

  const refreshInfo = useCallback(() => {
    setEmpty(!strokes.current.size);
    setCanUndo(Boolean(lastMine()));
  }, [lastMine]);

  const repaint = useCallback(() => {
    paintBoard(ctx(), strokes.current.values());
    refreshInfo();
  }, [refreshInfo]);

  const add = useCallback(
    (part) => {
      const isNew = !strokes.current.has(part.id);
      const { stroke, from } = addPart(strokes.current, part);
      drawStroke(ctx(), stroke, from);
      if (isNew) refreshInfo();
    },
    [refreshInfo],
  );

  // ---------- Mokalvu (dar SEND_MS e ek j vaar) ----------
  const flush = useCallback(() => {
    clearTimeout(sendTimer.current);
    sendTimer.current = null;
    const l = line.current;
    if (l?.unsent.length) {
      socket.emit('together:draw', { epoch: epoch.current, id: l.id, color: l.color, size: l.size, points: l.unsent });
      l.unsent = [];
    } else if (hover.current) {
      socket.emit('together:pointer', hover.current);
    }
    hover.current = null;
  }, []);
  const sendSoon = () => {
    if (!sendTimer.current) sendTimer.current = setTimeout(flush, SEND_MS);
  };

  useEffect(() => {
    strokes.current = new Map(board.strokes.map((s) => [s.id, { ...s, points: [...s.points] }]));
    repaint();
    return () => clearTimeout(sendTimer.current);
  }, [board, repaint]);

  // ---------- Samne vala nu kaam ----------
  useEffect(() => {
    const onDraw = (part) => {
      if (part.epoch !== epoch.current) return;
      add(part);
      setPeerPoint({ x: part.points[part.points.length - 2], y: part.points[part.points.length - 1], color: part.color });
    };
    const onPointer = (point) => setPeerPoint((before) => point && { color: before?.color, ...point });
    const onUndo = ({ id }) => {
      strokes.current.delete(id);
      repaint();
    };
    const onClear = ({ epoch: next, by }) => {
      epoch.current = next;
      strokes.current.clear();
      if (line.current) line.current.unsent = [];
      repaint();
      if (by !== me) handlers.current.onCleared();
    };
    const onBoardFull = () => handlers.current.onFull();
    const onPeer = ({ away }) => away && setPeerPoint(null);

    socket.on('together:draw', onDraw);
    socket.on('together:pointer', onPointer);
    socket.on('together:undo', onUndo);
    socket.on('together:cleared', onClear);
    socket.on('together:board-full', onBoardFull);
    socket.on('together:peer', onPeer);
    return () => {
      socket.off('together:draw', onDraw);
      socket.off('together:pointer', onPointer);
      socket.off('together:undo', onUndo);
      socket.off('together:cleared', onClear);
      socket.off('together:board-full', onBoardFull);
      socket.off('together:peer', onPeer);
    };
  }, [add, repaint, me]);

  // ---------- Mari aangli / mouse ----------
  const pointOf = (e) => {
    const r = canvasRef.current.getBoundingClientRect();
    return { x: clamp(((e.clientX - r.left) / r.width) * BOARD_SIZE), y: clamp(((e.clientY - r.top) / r.height) * BOARD_SIZE) };
  };

  const extend = ({ x, y }) => {
    const l = line.current;
    l.last = { x, y };
    l.unsent.push(x, y);
    add({ id: l.id, by: me, color: l.color, size: l.size, points: [x, y] });
    sendSoon();
  };

  const onPointerDown = (e) => {
    if (disabled || line.current || e.button !== 0) return; // biji aangli thi navi line nahi
    e.currentTarget.setPointerCapture(e.pointerId);
    const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    line.current = { id, color, size, pointerId: e.pointerId, unsent: [] };
    extend(pointOf(e));
  };
  const onPointerMove = (e) => {
    if (disabled) return;
    const l = line.current;
    const point = pointOf(e);
    if (!l) {
      hover.current = point;
      sendSoon();
    } else if (l.pointerId === e.pointerId && Math.hypot(point.x - l.last.x, point.y - l.last.y) >= MIN_MOVE) {
      extend(point);
    }
  };
  const onPointerEnd = (e) => {
    if (line.current?.pointerId !== e.pointerId) return;
    flush();
    line.current = null;
  };
  // Board parthi hati gaya (phone ma aangli upadi): samne aangli na dekhay
  const onPointerLeave = () => {
    if (line.current || disabled) return;
    clearTimeout(sendTimer.current);
    sendTimer.current = null;
    hover.current = null;
    socket.emit('together:pointer', null);
  };

  const undo = () => {
    const mine = lastMine();
    if (disabled || line.current || !mine) return;
    strokes.current.delete(mine.id);
    repaint();
    socket.emit('together:undo', { id: mine.id });
  };
  const clear = () => !disabled && socket.emit('together:clear'); // server thi pachhu aave tyare j saaf thay

  return {
    peerPoint,
    empty,
    canUndo,
    undo,
    clear,
    canvasProps: {
      ref: canvasRef,
      width: BOARD_SIZE,
      height: BOARD_SIZE,
      onPointerDown,
      onPointerMove,
      onPointerUp: onPointerEnd,
      onPointerCancel: onPointerEnd,
      onPointerLeave,
    },
    toFile: () =>
      new Promise((resolve) => {
        canvasRef.current.toBlob(
          (blob) => resolve(blob && new File([blob], `drawing-${Date.now()}.png`, { type: 'image/png' })),
          'image/png',
        );
      }),
  };
}
