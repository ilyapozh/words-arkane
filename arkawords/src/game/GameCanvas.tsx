import { useCallback, useEffect, useRef, useState } from "react";
import { type Ball, type Brick, type Paddle } from "./types";
import { Box } from "@mui/material";
import { useElementSize } from "../hooks/useElementSize";

// Responsive layout baseline (used to scale entities proportionally)
const BASE_W = 900;
const BASE_H = 600;

// Brick grid constants (kept constant by count; sizes scale)
const BRICK_ROWS = 4;
const BRICK_COLS = 8;

type Props = {
  onCollectWord: (word: string) => void;
};

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}
function toDegrees(rad: number) {
  return rad * (180 / Math.PI);
}
function toRadians(deg: number) {
  return deg * (Math.PI / 180);
}

function circleRectOverlap(
  cx: number,
  cy: number,
  r: number,
  rx: number,
  ry: number,
  rw: number,
  rh: number
) {
  const closestX = clamp(cx, rx, rx + rw);
  const closestY = clamp(cy, ry, ry + rh);
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy <= r * r;
}

function buildWords(count: number): string[] {
  const base = [
    "apple",
    "banana",
    "cherry",
    "dragon",
    "eagle",
    "forest",
    "gold",
    "harbor",
    "ivy",
    "jungle",
    "kite",
    "lemon",
    "mount",
    "nectar",
    "ocean",
    "pearl",
    "quest",
    "river",
    "stone",
    "tiger",
    "ultra",
    "valley",
    "whale",
    "xenon",
    "yarn",
    "zebra",
    "alpha",
    "bravo",
    "charlie",
    "delta",
    "echo",
    "foxtrot",
  ];
  while (base.length < count) base.push("word");
  return base.slice(0, count);
}

export default function GameCanvas({ onCollectWord }: Props) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const { width: wrapW, height: wrapH } = useElementSize(wrapRef);

  // Computed canvas size (fill available, keep reasonable aspect)
  const canvasW = Math.max(320, wrapW);
  const canvasH = Math.max(360, wrapH);
  const scale = Math.min(canvasW / BASE_W, canvasH / BASE_H);

  // Derived sizes (proportional to scale)
  const PADDLE_W = 120 * scale;
  const PADDLE_H = 16 * scale;
  const PADDLE_Y = canvasH - 40 * scale;
  const BALL_R = 8 * scale;
  const BALL_SPEED = 380 * scale;
  const FALL_SPEED = 60 * scale;
  const AIM_MIN_DEG = -150;
  const AIM_MAX_DEG = -30;

  // Brick sizes based on available width
  const gapX = 20 * scale;
  const gapY = 16 * scale;
  const marginX = 50 * scale;
  const marginY = 70 * scale;
  const bricksAreaW = canvasW - marginX * 2 - gapX * (BRICK_COLS - 1);
  const BRICK_W = bricksAreaW / BRICK_COLS;
  const BRICK_H = 32 * scale;

  type BrickLocal = Brick & { w: number; h: number };

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [gameOver, setGameOver] = useState(false);

  const paddleRef = useRef<Paddle>({
    x: (canvasW - PADDLE_W) / 2,
    y: PADDLE_Y,
    w: PADDLE_W,
    h: PADDLE_H,
  });

  const ballRef = useRef<Ball>({
    x: (canvasW - PADDLE_W) / 2 + PADDLE_W / 2,
    y: PADDLE_Y - BALL_R - 1,
    r: BALL_R,
    vx: 0,
    vy: 0,
    launched: false,
  });

  const bricksRef = useRef<BrickLocal[]>([]);
  const mouseRef = useRef<{ x: number; y: number }>({
    x: canvasW / 2,
    y: canvasH / 2,
  });
  const lastTsRef = useRef<number | null>(null);

  const rebuildBricks = useCallback(() => {
    const words = buildWords(BRICK_ROWS * BRICK_COLS);
    const arr: BrickLocal[] = [];
    let id = 0;
    for (let r = 0; r < BRICK_ROWS; r++) {
      for (let c = 0; c < BRICK_COLS; c++) {
        const x = marginX + c * (BRICK_W + gapX);
        const y = marginY + r * (BRICK_H + gapY);
        arr.push({
          id: id++,
          x,
          y,
          w: BRICK_W,
          h: BRICK_H,
          word: words[id - 1],
          state: "static",
          vy: 0,
        });
      }
    }
    bricksRef.current = arr;
  }, [BRICK_W, BRICK_H, gapX, gapY, marginX, marginY]);

  const resetGame = useCallback(() => {
    paddleRef.current = {
      x: (canvasW - PADDLE_W) / 2,
      y: PADDLE_Y,
      w: PADDLE_W,
      h: PADDLE_H,
    };
    ballRef.current = {
      x: (canvasW - PADDLE_W) / 2 + PADDLE_W / 2,
      y: PADDLE_Y - BALL_R - 1,
      r: BALL_R,
      vx: 0,
      vy: 0,
      launched: false,
    };
    rebuildBricks();
    setGameOver(false);
  }, [BALL_R, PADDLE_H, PADDLE_W, PADDLE_Y, canvasW, rebuildBricks]);

  const update = useCallback(
    (dt: number) => {
      if (gameOver) return;

      const b = ballRef.current;
      const p = paddleRef.current;
      const bricks = bricksRef.current;

      // Ball movement
      if (b.launched) {
        b.x += b.vx * dt;
        b.y += b.vy * dt;

        // Walls
        if (b.x - b.r < 0) {
          b.x = b.r;
          b.vx *= -1;
        }
        if (b.x + b.r > canvasW) {
          b.x = canvasW - b.r;
          b.vx *= -1;
        }
        if (b.y - b.r < 0) {
          b.y = b.r;
          b.vy *= -1;
        }

        // Bottom => game over
        if (b.y - b.r > canvasH) {
          setGameOver(true);
          return;
        }

        // Paddle catch (sticky)
        if (circleRectOverlap(b.x, b.y, b.r, p.x, p.y, p.w, p.h)) {
          b.launched = false;
          b.vx = 0;
          b.vy = 0;
          b.x = p.x + p.w / 2;
          b.y = p.y - b.r - 1;
        }

        // Brick collisions
        for (const brick of bricks) {
          if (brick.state !== "static") continue;
          if (
            circleRectOverlap(b.x, b.y, b.r, brick.x, brick.y, brick.w, brick.h)
          ) {
            // Reflect roughly by shallow axis
            const cx = clamp(b.x, brick.x, brick.x + brick.w);
            const cy = clamp(b.y, brick.y, brick.y + brick.h);
            const dx = b.x - cx;
            const dy = b.y - cy;
            if (Math.abs(dx) > Math.abs(dy)) b.vx *= -1;
            else b.vy *= -1;

            // Make brick fall
            brick.state = "falling";
            brick.vy = FALL_SPEED;
            break;
          }
        }
      }

      // Falling bricks
      for (const brick of bricks) {
        if (brick.state === "falling") {
          brick.y += (brick.vy ?? FALL_SPEED) * dt;

          // Catch by paddle => collect word
          if (
            brick.y + brick.h >= p.y &&
            brick.y <= p.y + p.h &&
            brick.x + brick.w >= p.x &&
            brick.x <= p.x + p.w
          ) {
            brick.state = "gone";
            onCollectWord(brick.word);
          }

          // Missed
          if (brick.y > canvasH) {
            brick.state = "gone";
          }
        }
      }
    },
    [canvasH, canvasW, FALL_SPEED, gameOver, onCollectWord]
  );

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D) => {
      const canvas = canvasRef.current!;
      const dpr = getDpr();

      // 1) Reset transform, clear full bitmap in device pixels, re-apply DPR transform
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // 2) Now draw using CSS-pixel units (canvasW/canvasH)
      // Arcade bg
      const grd = ctx.createLinearGradient(0, 0, 0, canvasH);
      grd.addColorStop(0, "#0b0f1a");
      grd.addColorStop(1, "#0a0a12");
      ctx.fillStyle = grd;
      ctx.fillRect(0, 0, canvasW, canvasH);

      // Subtle scanlines
      ctx.fillStyle = "rgba(255,255,255,0.03)";
      for (let y = 0; y < canvasH; y += 4 * scale) {
        ctx.fillRect(0, y, canvasW, 1);
      }

      // Bricks
      for (const brick of bricksRef.current) {
        if (brick.state === "gone") continue;
        const base = brick.state === "static" ? "#1f8fff" : "#68e3ff";
        ctx.fillStyle = base;
        ctx.strokeStyle = "rgba(255,255,255,0.25)";
        ctx.lineWidth = 2 * scale;
        const radius = 6 * scale;

        const { x, y, w, h } = brick;
        ctx.beginPath();
        ctx.moveTo(x + radius, y);
        ctx.arcTo(x + w, y, x + w, y + h, radius);
        ctx.arcTo(x + w, y + h, x, y + h, radius);
        ctx.arcTo(x, y + h, x, y, radius);
        ctx.arcTo(x, y, x + w, y, radius);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#ffffff";
        ctx.font = `${Math.max(12 * scale, 10)}px ui-sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(brick.word, x + w / 2, y + h / 2);
      }

      // Paddle (neon bar)
      const p = paddleRef.current;
      const paddleRadius = 10 * scale;
      ctx.save(); // prevent glow from leaking
      ctx.fillStyle = "#00d4a6";
      ctx.shadowColor = "#00d4a6";
      ctx.shadowBlur = 10 * scale;
      roundRect(ctx, p.x, p.y, p.w, p.h, paddleRadius);
      ctx.fill();
      ctx.restore();

      // Ball (glow)
      const b = ballRef.current;
      const gradBall = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r * 2);
      gradBall.addColorStop(0, "#ffffff");
      gradBall.addColorStop(1, "#7ee2ff");
      ctx.fillStyle = gradBall;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();

      // Aim line if not launched
      if (!b.launched && !gameOver) {
        const dx = mouseRef.current.x - b.x;
        const dy = mouseRef.current.y - b.y;
        let angle = Math.atan2(dy, dx);
        const deg = clamp(toDegrees(angle), AIM_MIN_DEG, AIM_MAX_DEG);
        angle = toRadians(deg);
        const L = 140 * scale;
        const ax = b.x + Math.cos(angle) * L;
        const ay = b.y + Math.sin(angle) * L;

        ctx.strokeStyle = "rgba(255,255,255,0.6)";
        ctx.lineWidth = 2 * scale;
        ctx.setLineDash([6 * scale, 6 * scale]);
        ctx.beginPath();
        ctx.moveTo(b.x, b.y);
        ctx.lineTo(ax, ay);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Game Over overlay
      if (gameOver) {
        ctx.fillStyle = "rgba(0,0,0,0.5)";
        ctx.fillRect(0, 0, canvasW, canvasH);
        ctx.fillStyle = "#fff";
        ctx.font = `bold ${24 * scale}px ui-sans-serif`;
        ctx.textAlign = "center";
        ctx.fillText("Game Over", canvasW / 2, canvasH / 2 - 10 * scale);
        ctx.font = `${14 * scale}px ui-sans-serif`;
        ctx.fillText(
          "Press R to restart",
          canvasW / 2,
          canvasH / 2 + 18 * scale
        );
      }
    },
    [AIM_MAX_DEG, AIM_MIN_DEG, canvasH, canvasW, gameOver, scale]
  );

  // Recompute canvas bitmap size on every layout change
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = getDpr();
    canvas.width = Math.floor(canvasW * dpr);
    canvas.height = Math.floor(canvasH * dpr);
    canvas.style.width = `${canvasW}px`;
    canvas.style.height = `${canvasH}px`;
    const ctx = canvas.getContext("2d")!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // const canvas = canvasRef.current;
    // if (!canvas) return;
    // const dpr = window.devicePixelRatio || 1;
    // canvas.width = Math.floor(canvasW * dpr);
    // canvas.height = Math.floor(canvasH * dpr);
    // canvas.style.width = `${canvasW}px`;
    // canvas.style.height = `${canvasH}px`;
    // const ctx = canvas.getContext('2d')!;
    // ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Keep paddle/ball well positioned after size change
    paddleRef.current.y = PADDLE_Y;
    paddleRef.current.w = PADDLE_W;
    paddleRef.current.h = PADDLE_H;

    if (!ballRef.current.launched) {
      ballRef.current.r = BALL_R;
      ballRef.current.x = paddleRef.current.x + paddleRef.current.w / 2;
      ballRef.current.y = paddleRef.current.y - ballRef.current.r - 1;
    } else {
      ballRef.current.r = BALL_R;
    }

    rebuildBricks();
  }, [canvasW, canvasH, PADDLE_W, PADDLE_H, PADDLE_Y, BALL_R, rebuildBricks]);

  // Mouse controls (map to canvas client rect)
  useEffect(() => {
    const canvas = canvasRef.current!;
    function onMove(e: MouseEvent) {
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      mouseRef.current.x = mx;
      mouseRef.current.y = my;

      const p = paddleRef.current;
      p.x = clamp(mx - p.w / 2, 0, canvasW - p.w);

      const b = ballRef.current;
      if (!b.launched) {
        b.x = p.x + p.w / 2;
        b.y = p.y - b.r - 1;
      }
    }
    canvas.addEventListener("mousemove", onMove);
    return () => canvas.removeEventListener("mousemove", onMove);
  }, [canvasW]);

  // Click to launch
  useEffect(() => {
    const canvas = canvasRef.current!;
    function onClick() {
      const b = ballRef.current;
      if (!b.launched && !gameOver) {
        const p = paddleRef.current;
        const dx = mouseRef.current.x - (p.x + p.w / 2);
        const dy = mouseRef.current.y - (p.y - b.r - 1);
        let angle = Math.atan2(dy, dx);
        const deg = clamp(toDegrees(angle), AIM_MIN_DEG, AIM_MAX_DEG);
        angle = toRadians(deg);
        b.vx = Math.cos(angle) * BALL_SPEED;
        b.vy = Math.sin(angle) * BALL_SPEED;
        b.launched = true;
      }
    }
    canvas.addEventListener("click", onClick);
    return () => canvas.removeEventListener("click", onClick);
  }, [BALL_SPEED, gameOver, AIM_MAX_DEG, AIM_MIN_DEG]);

  // Restart key
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key.toLowerCase() === "r") resetGame();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [resetGame]);

  // Main loop
  useEffect(() => {
    let raf = 0;
    const tick = (ts: number) => {
      const canvas = canvasRef.current!;
      const ctx = canvas.getContext("2d")!;
      if (lastTsRef.current === null) lastTsRef.current = ts;
      const dt = (ts - lastTsRef.current) / 1000;
      lastTsRef.current = ts;

      update(dt);
      draw(ctx);

      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [draw, update]);

  function getDpr() {
    return window.devicePixelRatio || 1;
  }

  return (
    <Box
      ref={wrapRef}
      sx={{
        flex: 1,
        minWidth: 0,
        display: "grid",
        placeItems: "center",
        borderRadius: 2,
      }}
    >
      <Box
        sx={{
          borderRadius: 2,
          overflow: "hidden",
          boxShadow: 3,
          border: "1px solid rgba(255,255,255,0.08)",
          width: "100%",
          height: "100%",
          maxWidth: "100%",
          maxHeight: "100%",
          display: "grid",
          placeItems: "center",
          background:
            "linear-gradient(180deg, rgba(255,255,255,0.03) 0%, rgba(255,255,255,0) 100%)",
        }}
      >
        <canvas ref={canvasRef} />
      </Box>
    </Box>
  );
}

// Helpers
function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}
