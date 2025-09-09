import { useCallback, useEffect, useRef, useState } from 'react';
import {type Ball,type Brick,type Paddle } from './types';
import {
  CANVAS_W, CANVAS_H, PADDLE_W, PADDLE_H, PADDLE_Y,
  BALL_R, BALL_SPEED,
  BRICK_ROWS, BRICK_COLS, BRICK_W, BRICK_H, BRICK_GAP_X, BRICK_GAP_Y, BRICK_OFFSET_X, BRICK_OFFSET_Y,
  FALL_SPEED, AIM_MIN_DEG, AIM_MAX_DEG
} from './constants';
import { Box } from '@mui/material';

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function length(x: number, y: number) {
  return Math.hypot(x, y);
}

function toDegrees(rad: number) {
  return rad * (180 / Math.PI);
}

function toRadians(deg: number) {
  return deg * (Math.PI / 180);
}

function circleRectOverlap(cx: number, cy: number, r: number, rx: number, ry: number, rw: number, rh: number) {
  const closestX = clamp(cx, rx, rx + rw);
  const closestY = clamp(cy, ry, ry + rh);
  const dx = cx - closestX;
  const dy = cy - closestY;
  return (dx * dx + dy * dy) <= r * r;
}

function buildWords(): string[] {
  // Sample words; expand/replace with your language content
  const base = [
    'apple','banana','cherry','dragon','eagle','forest','gold','harbor',
    'ivy','jungle','kite','lemon','mount','nectar','ocean','pearl',
    'quest','river','stone','tiger','ultra','valley','whale','xenon',
    'yarn','zebra','alpha','bravo','charlie','delta','echo','foxtrot'
  ];
  // Ensure at least BRICK_ROWS*BRICK_COLS words
  while (base.length < BRICK_ROWS * BRICK_COLS) base.push('word');
  return base.slice(0, BRICK_ROWS * BRICK_COLS);
}

function makeBricks(): Brick[] {
  const words = buildWords();
  const bricks: Brick[] = [];
  let id = 0;
  for (let r = 0; r < BRICK_ROWS; r++) {
    for (let c = 0; c < BRICK_COLS; c++) {
      const x = BRICK_OFFSET_X + c * (BRICK_W + BRICK_GAP_X);
      const y = BRICK_OFFSET_Y + r * (BRICK_H + BRICK_GAP_Y);
      bricks.push({
        id: id++,
        x, y,
        w: BRICK_W,
        h: BRICK_H,
        word: words[id - 1],
        state: 'static',
        vy: 0
      });
    }
  }
  return bricks;
}

function clampAimAngle(angleDeg: number) {
  return clamp(angleDeg, AIM_MIN_DEG, AIM_MAX_DEG);
}

type Props = {
  onCollectWord: (word: string) => void;
};

export default function GameCanvas({ onCollectWord }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [gameOver, setGameOver] = useState(false);

  const paddleRef = useRef<Paddle>({
    x: (CANVAS_W - PADDLE_W) / 2,
    y: PADDLE_Y,
    w: PADDLE_W,
    h: PADDLE_H
  });

  const ballRef = useRef<Ball>({
    x: (CANVAS_W - PADDLE_W) / 2 + PADDLE_W / 2,
    y: PADDLE_Y - BALL_R - 1,
    r: BALL_R,
    vx: 0,
    vy: 0,
    launched: false
  });

  const bricksRef = useRef<Brick[]>(makeBricks());
  const mouseRef = useRef<{x: number; y: number}>({ x: CANVAS_W / 2, y: CANVAS_H / 2 });
  const lastTsRef = useRef<number | null>(null);

  const resetGame = useCallback(() => {
    paddleRef.current = {
      x: (CANVAS_W - PADDLE_W) / 2,
      y: PADDLE_Y,
      w: PADDLE_W,
      h: PADDLE_H
    };
    ballRef.current = {
      x: (CANVAS_W - PADDLE_W) / 2 + PADDLE_W / 2,
      y: PADDLE_Y - BALL_R - 1,
      r: BALL_R,
      vx: 0,
      vy: 0,
      launched: false
    };
    bricksRef.current = makeBricks();
    setGameOver(false);
  }, []);

  // Resize for HiDPI
  useEffect(() => {
    const canvas = canvasRef.current!;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = CANVAS_W * dpr;
    canvas.height = CANVAS_H * dpr;
    canvas.style.width = `${CANVAS_W}px`;
    canvas.style.height = `${CANVAS_H}px`;
    const ctx = canvas.getContext('2d')!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }, []);

  // Mouse movement controls the paddle; position is clamped to canvas
  useEffect(() => {
    const canvas = canvasRef.current!;
    function onMove(e: MouseEvent) {
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      mouseRef.current.x = mx;
      mouseRef.current.y = my;

      const p = paddleRef.current;
      p.x = clamp(mx - p.w / 2, 0, CANVAS_W - p.w);

      // If ball is not launched, keep it stuck to paddle top center
      const b = ballRef.current;
      if (!b.launched) {
        b.x = p.x + p.w / 2;
        b.y = p.y - b.r - 1;
      }
    }
    canvas.addEventListener('mousemove', onMove);
    return () => canvas.removeEventListener('mousemove', onMove);
  }, []);

  // Click to launch the ball along the aim line
  useEffect(() => {
    const canvas = canvasRef.current!;
    function onClick() {
      const b = ballRef.current;
      if (!b.launched && !gameOver) {
        const p = paddleRef.current;
        const dx = mouseRef.current.x - (p.x + p.w / 2);
        const dy = mouseRef.current.y - (p.y - b.r - 1);
        let angle = Math.atan2(dy, dx); // radians
        // Clamp angle
        angle = toRadians(clampAimAngle(toDegrees(angle)));
        b.vx = Math.cos(angle) * BALL_SPEED;
        b.vy = Math.sin(angle) * BALL_SPEED;
        b.launched = true;
      }
    }
    canvas.addEventListener('click', onClick);
    return () => canvas.removeEventListener('click', onClick);
  }, [gameOver]);

  // Key to restart
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key.toLowerCase() === 'r') resetGame();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [resetGame]);

  // Main loop
  useEffect(() => {
    let raf = 0;
    const tick = (ts: number) => {
      const canvas = canvasRef.current!;
      const ctx = canvas.getContext('2d')!;
      if (lastTsRef.current === null) lastTsRef.current = ts;
      const dt = (ts - lastTsRef.current) / 1000;
      lastTsRef.current = ts;

      update(dt);
      draw(ctx);

      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  function update(dt: number) {
    if (gameOver) return;

    const b = ballRef.current;
    const p = paddleRef.current;
    const bricks = bricksRef.current;

    // Update ball
    if (b.launched) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;

      // Walls
      if (b.x - b.r < 0) { b.x = b.r; b.vx *= -1; }
      if (b.x + b.r > CANVAS_W) { b.x = CANVAS_W - b.r; b.vx *= -1; }
      if (b.y - b.r < 0) { b.y = b.r; b.vy *= -1; }

      // Bottom => game over
      if (b.y - b.r > CANVAS_H) {
        setGameOver(true);
        return;
      }

      // Paddle catch (sticky)
      if (circleRectOverlap(b.x, b.y, b.r, p.x, p.y, p.w, p.h)) {
        b.launched = false;
        b.vx = 0; b.vy = 0;
        b.x = p.x + p.w / 2;
        b.y = p.y - b.r - 1;
      }

      // Brick collisions (only with STATIC bricks)
      for (const brick of bricks) {
        if (brick.state !== 'static') continue;
        if (circleRectOverlap(b.x, b.y, b.r, brick.x, brick.y, brick.w, brick.h)) {
          // reflect: simple approach, invert vy by default; adjust vx if hit sides
          // Determine shallow axis
          const cx = clamp(b.x, brick.x, brick.x + brick.w);
          const cy = clamp(b.y, brick.y, brick.y + brick.h);
          const dx = b.x - cx;
          const dy = b.y - cy;
          if (Math.abs(dx) > Math.abs(dy)) b.vx *= -1; else b.vy *= -1;

          // Mark brick to fall
          brick.state = 'falling';
          brick.vy = FALL_SPEED;
          break; // one collision per frame is fine
        }
      }
    }

    // Update falling bricks
    for (const brick of bricks) {
      if (brick.state === 'falling') {
        brick.y += brick.vy * dt;

        // Catch by paddle => collect word
        if (brick.y + brick.h >= p.y &&
            brick.y <= p.y + p.h &&
            brick.x + brick.w >= p.x &&
            brick.x <= p.x + p.w) {
          brick.state = 'gone';
          onCollectWord(brick.word);
        }

        // Missed (fell below screen)
        if (brick.y > CANVAS_H) {
          brick.state = 'gone';
        }
      }
    }
  }

  function draw(ctx: CanvasRenderingContext2D) {
    // Clear
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    // Background
    ctx.fillStyle = '#0e0e12';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Bricks
    for (const brick of bricksRef.current) {
      if (brick.state === 'gone') continue;
      ctx.fillStyle = brick.state === 'static' ? '#3949ab' : '#90caf9';
      ctx.fillRect(brick.x, brick.y, brick.w, brick.h);

      // Text
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(brick.word, brick.x + brick.w / 2, brick.y + brick.h / 2);
    }

    // Paddle
    const p = paddleRef.current;
    ctx.fillStyle = '#26a69a';
    ctx.fillRect(p.x, p.y, p.w, p.h);

    // Ball
    const b = ballRef.current;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();

    // Aim line if not launched
    if (!b.launched && !gameOver) {
      const dx = mouseRef.current.x - b.x;
      const dy = mouseRef.current.y - b.y;
      let angle = Math.atan2(dy, dx);
      angle = toRadians(clampAimAngle(toDegrees(angle)));
      const L = 120;
      const ax = b.x + Math.cos(angle) * L;
      const ay = b.y + Math.sin(angle) * L;

      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(ax, ay);
      ctx.stroke();
    }

    // Game Over overlay
    if (gameOver) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 32px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Game Over', CANVAS_W / 2, CANVAS_H / 2 - 10);
      ctx.font = '16px sans-serif';
      ctx.fillText('Press R to restart', CANVAS_W / 2, CANVAS_H / 2 + 20);
    }
  }

  return (
    <Box
      sx={{
        width: CANVAS_W,
        height: CANVAS_H,
        borderRadius: 2,
        overflow: 'hidden',
        boxShadow: 3,
        border: '1px solid rgba(255,255,255,0.08)'
      }}
    >
      <canvas ref={canvasRef} />
    </Box>
  );
}
