import { motion } from 'motion/react';
import { useMemo } from 'react';

// ============ SHAPE DEFINITIONS ============

/**
 * SVG path generators for each shape
 * All shapes are centered at (cx, cy) and sized to fit within radius
 */
const SHAPES = {
  circle: (cx: number, cy: number, r: number): string => {
    // Circle as path using arc commands
    return `M ${cx - r} ${cy} a ${r} ${r} 0 1 0 ${r * 2} 0 a ${r} ${r} 0 1 0 -${r * 2} 0`;
  },

  triangle: (cx: number, cy: number, r: number): string => {
    // Make triangle roughly same visual size as circle (use r as the "radius")
    const size = r * 2; // Same as circle diameter
    const height = (size * Math.sqrt(3)) / 2;
    const top = cy - (height * 2) / 3;
    const bottom = cy + height / 3;
    const left = cx - size / 2;
    const right = cx + size / 2;
    return `M ${cx} ${top} L ${right} ${bottom} L ${left} ${bottom} Z`;
  },

  square: (cx: number, cy: number, r: number): string => {
    // Make square roughly same visual size as circle
    const size = r * 2; // Same as circle diameter
    const half = size / 2;
    return `M ${cx - half} ${cy - half} L ${cx + half} ${cy - half} L ${cx + half} ${cy + half} L ${cx - half} ${cy + half} Z`;
  },

  X: (cx: number, cy: number, r: number): string => {
    // Make X roughly same visual size as circle
    const size = r * 2;
    const half = size / 2;
    const thickness = size * 0.2;
    // Two diagonal rectangles forming an X
    return `M ${cx - half} ${cy - half + thickness} L ${cx - half + thickness} ${cy - half} L ${cx + half} ${cy + half - thickness} L ${cx + half - thickness} ${cy + half} Z M ${cx + half - thickness} ${cy - half} L ${cx + half} ${cy - half + thickness} L ${cx - half + thickness} ${cy + half} L ${cx - half} ${cy + half - thickness} Z`;
  },

  pentagon: (cx: number, cy: number, r: number): string => {
    // Make pentagon roughly same visual size as circle (inscribe in circle of radius r)
    const angles = [0, 1, 2, 3, 4].map(i => (Math.PI * 2 * i) / 5 - Math.PI / 2);
    const points = angles.map(angle => `${cx + r * Math.cos(angle)} ${cy + r * Math.sin(angle)}`);
    return `M ${points[0]} L ${points[1]} L ${points[2]} L ${points[3]} L ${points[4]} Z`;
  },
} as const;

type ShapeType = keyof typeof SHAPES;

const SHAPE_SEQUENCE: readonly ShapeType[] = [
  'triangle',
  'square',
  'circle',
  'X',
  'pentagon',
] as const;

// Phase 4 final shapes: X O X O X pattern
const PHASE4_SHAPES: readonly ShapeType[] = ['X', 'circle', 'X', 'circle', 'X'] as const;

// Tic-tac-toe board configuration
// Grid: 3x3 with cell spacing of 100px, centered at (300, 150)
// Layout:
//   X O _
//   _ X _
//   _ O X
const TIC_TAC_TOE_POSITIONS = [
  { x: 200, y: 50 }, // Dot 0 → Top-left (X)
  { x: 300, y: 50 }, // Dot 1 → Top-middle (O)
  { x: 300, y: 150 }, // Dot 2 → Center (X) - EXACTLY CENTERED
  { x: 300, y: 250 }, // Dot 3 → Bottom-middle (O)
  { x: 400, y: 250 }, // Dot 4 → Bottom-right (X)
] as const;

// ============ TYPES ============

type PhaseKeyframes = {
  times: number[]; // Absolute times in seconds
  x: number[];
  y: number[];
  scale: number[];
  rotate: number[];
  shape1Opacity: number[];
  shape2Opacity: number[];
  shape3Opacity?: number[]; // Optional third shape for second morph
};

type DotTimeline = {
  x: number[];
  y: number[];
  scale: number[];
  rotate: number[];
  shape1Opacity: number[];
  shape2Opacity: number[];
  shape3Opacity?: number[]; // Optional third shape
  times: number[]; // Normalized [0, 1]
  totalDuration: number;
  shape1: ShapeType; // Initial shape (circle)
  shape2: ShapeType; // Shape after first morph
  shape3?: ShapeType; // Shape after second morph (if applicable)
};

type PhaseConfig = {
  popUp: number;
  hold: number;
  popDown: number;
  pause: number;
};

// ============ TIMING CONFIGURATION ============

const TIMING_CONFIG: PhaseConfig = {
  popUp: 0.15,
  hold: 0.2,
  popDown: 0.15,
  pause: 1.0,
};

// ============ PHASE BUILDERS ============

function buildBouncePhase(
  dotIndex: number,
  direction: 'forward' | 'reverse',
  startTime: number,
  config: PhaseConfig,
  isShape1Active: boolean,
  currentRotation: number,
  currentX: number
): PhaseKeyframes {
  const { popUp, hold, popDown } = config;
  const popCycle = popUp + hold + popDown;

  const sequenceIndex = direction === 'forward' ? dotIndex : 4 - dotIndex;
  const popStart = startTime + sequenceIndex * popCycle;

  // During bounce, show the current shape only (no transition)
  const shape1Opacity = isShape1Active ? 1 : 0;
  const shape2Opacity = isShape1Active ? 0 : 1;

  return {
    times: [
      popStart - 0.001,
      popStart,
      popStart + popUp,
      popStart + popUp + hold,
      popStart + popCycle,
    ],
    x: [currentX, currentX, currentX, currentX, currentX],
    y: [0, 0, -15, -15, 0],
    scale: [1, 1, 1, 1, 1],
    rotate: [currentRotation, currentRotation, currentRotation, currentRotation, currentRotation],
    shape1Opacity: [shape1Opacity, shape1Opacity, shape1Opacity, shape1Opacity, shape1Opacity],
    shape2Opacity: [shape2Opacity, shape2Opacity, shape2Opacity, shape2Opacity, shape2Opacity],
  };
}

function buildSpinMorphPhase(
  dotIndex: number,
  direction: 'forward' | 'reverse',
  startTime: number,
  config: PhaseConfig,
  currentRotation: number,
  currentX: number
): PhaseKeyframes {
  const { popUp, hold, popDown } = config;
  const popCycle = popUp + hold + popDown;

  const sequenceIndex = direction === 'forward' ? dotIndex : 4 - dotIndex;
  const popStart = startTime + sequenceIndex * popCycle;

  // Rotation amount must be multiple of 360 to land back at same visual position
  const rotationAmount = 720; // 2 full rotations

  // Generate keyframes for smooth cross-fade and rotation
  const numSamples = 12;
  const times: number[] = [];
  const xKeyframes: number[] = [];
  const yKeyframes: number[] = [];
  const scaleKeyframes: number[] = [];
  const rotateKeyframes: number[] = [];
  const shape1OpacityKeyframes: number[] = [];
  const shape2OpacityKeyframes: number[] = [];

  for (let i = 0; i <= numSamples; i++) {
    const progress = i / numSamples;
    const time = popStart + progress * popCycle;
    const elapsed = time - popStart;

    times.push(time);

    xKeyframes.push(currentX);
    scaleKeyframes.push(1);

    // Calculate y position with easing
    if (elapsed < popUp) {
      // Rising
      const riseProgress = elapsed / popUp;
      yKeyframes.push(-15 * riseProgress);
    } else if (elapsed < popUp + hold) {
      // At peak
      yKeyframes.push(-15);
    } else {
      // Falling
      const fallProgress = (elapsed - popUp - hold) / popDown;
      yKeyframes.push(-15 * (1 - fallProgress));
    }

    // Rotate from currentRotation to finalRotation during flight only
    rotateKeyframes.push(currentRotation + rotationAmount * progress);

    // Cross-fade: shape1 fades out, shape2 fades in
    shape1OpacityKeyframes.push(1 - progress);
    shape2OpacityKeyframes.push(progress);
  }

  return {
    times,
    x: xKeyframes,
    y: yKeyframes,
    scale: scaleKeyframes,
    rotate: rotateKeyframes,
    shape1Opacity: shape1OpacityKeyframes,
    shape2Opacity: shape2OpacityKeyframes,
  };
}

function buildSecondMorphPhase(
  dotIndex: number,
  direction: 'forward' | 'reverse',
  startTime: number,
  config: PhaseConfig,
  currentRotation: number,
  currentX: number
): PhaseKeyframes {
  const { popUp, hold, popDown } = config;
  const popCycle = popUp + hold + popDown;

  const sequenceIndex = direction === 'forward' ? dotIndex : 4 - dotIndex;
  const popStart = startTime + sequenceIndex * popCycle;

  // Rotation amount must be multiple of 360 to land back at same visual position
  const rotationAmount = 720; // 2 full rotations

  // Generate keyframes for smooth cross-fade and rotation (shape2 → shape3)
  const numSamples = 12;
  const times: number[] = [];
  const xKeyframes: number[] = [];
  const yKeyframes: number[] = [];
  const scaleKeyframes: number[] = [];
  const rotateKeyframes: number[] = [];
  const shape1OpacityKeyframes: number[] = [];
  const shape2OpacityKeyframes: number[] = [];
  const shape3OpacityKeyframes: number[] = [];

  for (let i = 0; i <= numSamples; i++) {
    const progress = i / numSamples;
    const time = popStart + progress * popCycle;
    const elapsed = time - popStart;

    times.push(time);

    xKeyframes.push(currentX);
    scaleKeyframes.push(1);

    // Calculate y position with easing
    if (elapsed < popUp) {
      // Rising
      const riseProgress = elapsed / popUp;
      yKeyframes.push(-15 * riseProgress);
    } else if (elapsed < popUp + hold) {
      // At peak
      yKeyframes.push(-15);
    } else {
      // Falling
      const fallProgress = (elapsed - popUp - hold) / popDown;
      yKeyframes.push(-15 * (1 - fallProgress));
    }

    // Rotate from currentRotation to finalRotation during flight only
    rotateKeyframes.push(currentRotation + rotationAmount * progress);

    // Cross-fade: shape2 fades out, shape3 fades in
    shape1OpacityKeyframes.push(0); // shape1 stays invisible
    shape2OpacityKeyframes.push(1 - progress);
    shape3OpacityKeyframes.push(progress);
  }

  return {
    times,
    x: xKeyframes,
    y: yKeyframes,
    scale: scaleKeyframes,
    rotate: rotateKeyframes,
    shape1Opacity: shape1OpacityKeyframes,
    shape2Opacity: shape2OpacityKeyframes,
    shape3Opacity: shape3OpacityKeyframes,
  };
}

function buildScaleTranslatePhase(
  dotIndex: number,
  startTime: number,
  duration: number,
  currentX: number,
  currentRotation: number,
  hasShape3: boolean,
  centerY: number
): PhaseKeyframes {
  const targetPos = TIC_TAC_TOE_POSITIONS[dotIndex];
  if (!targetPos) {
    throw new Error(`Invalid dotIndex: ${dotIndex}`);
  }
  const targetScale = 2.5; // Reduced from 3.6 (30% smaller)

  // All dots move simultaneously (no wave pattern)
  const startT = startTime;
  const endT = startTime + duration;

  const shape1Opacity = 0; // Circle is gone
  const shape2Opacity = hasShape3 ? 0 : 1; // Shape2 visible only if no shape3
  const shape3Opacity = hasShape3 ? 1 : 0; // Shape3 visible if it exists

  return {
    times: [startT, endT],
    x: [currentX, targetPos.x],
    y: [0, targetPos.y - centerY], // Offset from centerY to target y
    scale: [1, targetScale],
    rotate: [currentRotation, currentRotation], // No rotation change
    shape1Opacity: [shape1Opacity, shape1Opacity],
    shape2Opacity: [shape2Opacity, shape2Opacity],
    shape3Opacity: [shape3Opacity, shape3Opacity],
  };
}

// ============ TIMELINE ORCHESTRATION ============

type MasterTimeline = {
  phases: Array<{
    start: number;
    type: 'bounce' | 'spin-morph' | 'second-morph' | 'scale-translate';
    direction?: 'forward' | 'reverse';
    duration?: number;
  }>;
  totalDuration: number;
  gridLinesStart: number;
  gridLineDuration: number;
  victoryLineStart: number;
  victoryLineDuration: number;
  config: PhaseConfig;
};

function buildMasterTimeline(config: PhaseConfig): MasterTimeline {
  const popCycle = config.popUp + config.hold + config.popDown;
  const waveTime = 5 * popCycle;
  const scaleTranslateDuration = 0.8; // Duration for scale/translate animation
  const gridLineDuration = 1.0; // Duration for each grid line to draw
  const victoryLineDuration = 1.0; // Duration for victory line to draw
  const finalPause = 1.0; // Pause after everything is complete

  let time = 0;

  const phase1Start = time;
  time += waveTime + config.pause;

  const phase2Start = time;
  time += waveTime + config.pause;

  const phase3Start = time;
  time += waveTime + config.pause;

  const phase4Start = time;
  time += waveTime + config.pause;

  const phase5Start = time;
  time += scaleTranslateDuration;

  // Pause for 1 second after shapes reach position
  time += 1.0;

  // Draw 4 grid lines, one at a time (1 second each)
  const gridLinesStart = time;
  time += gridLineDuration * 4;

  // Draw victory line
  const victoryLineStart = time;
  time += victoryLineDuration;

  // Final pause before loop
  time += finalPause;

  const totalDuration = time;

  return {
    phases: [
      { start: phase1Start, type: 'bounce' as const, direction: 'forward' as const },
      { start: phase2Start, type: 'bounce' as const, direction: 'reverse' as const },
      { start: phase3Start, type: 'spin-morph' as const, direction: 'forward' as const },
      { start: phase4Start, type: 'second-morph' as const, direction: 'reverse' as const },
      { start: phase5Start, type: 'scale-translate' as const, duration: scaleTranslateDuration },
    ],
    totalDuration,
    gridLinesStart,
    gridLineDuration,
    victoryLineStart,
    victoryLineDuration,
    config,
  };
}

function mergeKeyframes(
  phases: PhaseKeyframes[],
  totalDuration: number,
  shape1: ShapeType,
  shape2: ShapeType,
  shape3?: ShapeType
): DotTimeline {
  // Collect all unique times and sort
  const allTimes = phases.flatMap(p => p.times).sort((a, b) => a - b);
  const uniqueTimes = [...new Set(allTimes)];

  // For each unique time, find values from the appropriate phase
  const x: number[] = [];
  const y: number[] = [];
  const scale: number[] = [];
  const rotate: number[] = [];
  const shape1Opacity: number[] = [];
  const shape2Opacity: number[] = [];
  const shape3Opacity: number[] = [];

  for (const time of uniqueTimes) {
    // Find which phase this time belongs to
    const phase = phases.find(p => p.times.includes(time));
    if (phase) {
      const idx = phase.times.indexOf(time);
      const xVal = phase.x[idx];
      const yVal = phase.y[idx];
      const scaleVal = phase.scale[idx];
      const rotateVal = phase.rotate[idx];
      const shape1OpacityVal = phase.shape1Opacity[idx];
      const shape2OpacityVal = phase.shape2Opacity[idx];

      if (
        xVal !== undefined &&
        yVal !== undefined &&
        scaleVal !== undefined &&
        rotateVal !== undefined &&
        shape1OpacityVal !== undefined &&
        shape2OpacityVal !== undefined
      ) {
        x.push(xVal);
        y.push(yVal);
        scale.push(scaleVal);
        rotate.push(rotateVal);
        shape1Opacity.push(shape1OpacityVal);
        shape2Opacity.push(shape2OpacityVal);
        shape3Opacity.push(phase.shape3Opacity?.[idx] ?? 0);
      }
    }
  }

  // Normalize times to [0, 1]
  const normalizedTimes = uniqueTimes.map(t => t / totalDuration);

  return {
    x,
    y,
    scale,
    rotate,
    shape1Opacity,
    shape2Opacity,
    shape3Opacity: shape3 ? shape3Opacity : undefined,
    times: normalizedTimes,
    totalDuration,
    shape1,
    shape2,
    shape3,
  };
}

function buildDotTimeline(
  dotIndex: number,
  startX: number,
  spacing: number,
  centerY: number
): DotTimeline {
  const master = buildMasterTimeline(TIMING_CONFIG);
  const allKeyframes: PhaseKeyframes[] = [];

  // Shape 1 is always circle, Shape 2 is the dot's unique shape, Shape 3 is the final shape
  const shape1: ShapeType = 'circle';
  const shape2 = SHAPE_SEQUENCE[dotIndex];
  const shape3 = PHASE4_SHAPES[dotIndex];

  if (!shape2 || !shape3) {
    throw new Error(`Invalid dotIndex: ${dotIndex}`);
  }

  let isShape1Active = true; // Start with circle
  let hasShape3 = false; // Track if we've morphed to shape3
  let currentRotation = 0; // Track rotation across phases
  let currentX = startX + dotIndex * spacing; // Track x position

  const popCycle = master.config.popUp + master.config.hold + master.config.popDown;
  const waveTime = 5 * popCycle;

  for (let i = 0; i < master.phases.length; i++) {
    const phase = master.phases[i];
    if (!phase) continue;

    if (phase.type === 'spin-morph' && phase.direction) {
      // First morph: shape1 (circle) → shape2 (unique shape)
      allKeyframes.push(
        buildSpinMorphPhase(
          dotIndex,
          phase.direction,
          phase.start,
          master.config,
          currentRotation,
          currentX
        )
      );
      currentRotation += 720; // Increment by 720 degrees (2 full rotations)
      isShape1Active = false; // After morph, shape2 is active
    } else if (phase.type === 'second-morph' && phase.direction) {
      // Second morph: shape2 → shape3 (X O X O X pattern)
      allKeyframes.push(
        buildSecondMorphPhase(
          dotIndex,
          phase.direction,
          phase.start,
          master.config,
          currentRotation,
          currentX
        )
      );
      currentRotation += 720; // Increment by 720 degrees (2 full rotations)
      hasShape3 = true; // After second morph, shape3 is active
    } else if (phase.type === 'scale-translate' && phase.duration !== undefined) {
      // Phase 5: Scale and translate to tic-tac-toe positions
      allKeyframes.push(
        buildScaleTranslatePhase(
          dotIndex,
          phase.start,
          phase.duration,
          currentX,
          currentRotation,
          hasShape3,
          centerY
        )
      );
      const targetPos = TIC_TAC_TOE_POSITIONS[dotIndex];
      if (targetPos) {
        currentX = targetPos.x; // Update x to final position
      }
    } else if (phase.type === 'bounce' && phase.direction) {
      // Regular bounce - no rotation
      allKeyframes.push(
        buildBouncePhase(
          dotIndex,
          phase.direction,
          phase.start,
          master.config,
          isShape1Active,
          currentRotation,
          currentX
        )
      );
      // currentRotation stays the same
    }

    // Add pause keyframes between phases (except for scale-translate which handles its own end state)
    const nextPhase = master.phases[i + 1];
    if (nextPhase && phase.type !== 'scale-translate') {
      const phaseEndTime = phase.start + waveTime;
      const shape1Opacity = isShape1Active ? 1 : 0;
      const shape2Opacity = !isShape1Active && !hasShape3 ? 1 : 0;
      const shape3Opacity = hasShape3 ? 1 : 0;

      allKeyframes.push({
        times: [phaseEndTime, nextPhase.start - 0.001],
        x: [currentX, currentX],
        y: [0, 0],
        scale: [1, 1],
        rotate: [currentRotation, currentRotation],
        shape1Opacity: [shape1Opacity, shape1Opacity],
        shape2Opacity: [shape2Opacity, shape2Opacity],
        shape3Opacity: [shape3Opacity, shape3Opacity],
      });
    }
  }

  return mergeKeyframes(allKeyframes, master.totalDuration, shape1, shape2, shape3);
}

// ============ COMPONENT ============

// Pre-compute master timeline at module level
const MASTER_TIMELINE = buildMasterTimeline(TIMING_CONFIG);

interface AnimatedLineProps {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  startTime: number;
  duration: number;
  totalDuration: number;
  strokeWidth?: number;
}

function AnimatedLine({
  x1,
  y1,
  x2,
  y2,
  startTime,
  duration,
  totalDuration,
  strokeWidth = 6,
}: AnimatedLineProps) {
  return (
    <motion.line
      x1={x1}
      y1={y1}
      x2={x2}
      y2={y2}
      stroke="var(--primary)"
      strokeWidth={strokeWidth}
      strokeLinecap="butt"
      initial={{ pathLength: 0, opacity: 0 }}
      animate={{
        pathLength: [0, 0, 1, 1],
        opacity: [0, 0, 1, 1],
      }}
      transition={{
        duration: totalDuration,
        times: [0, startTime / totalDuration, (startTime + duration) / totalDuration, 1],
        repeat: Infinity,
        ease: 'linear',
      }}
    />
  );
}

export const LoadingShapesAnimation = () => {
  const dots = [0, 1, 2, 3, 4];
  const radius = 6;
  const spacing = 80; // Much more spacing between initial dots
  const startX = 140; // Centered: viewBox center (300) - (4 * spacing / 2) = 300 - 160 = 140
  const centerY = 150; // Centered in new larger viewBox (300/2)

  // Pre-calculate all timelines once
  const timelines = useMemo(() => {
    const result = dots.map(i => buildDotTimeline(i, startX, spacing, centerY));
    return result;
  }, []);

  // Use pre-computed master timeline
  const master = MASTER_TIMELINE;

  return (
    <div className="flex items-center justify-center bg-background">
      <svg width="600" height="300" viewBox="0 0 600 300" aria-hidden="true">
        {dots.map(index => {
          const timeline = timelines[index];
          if (!timeline) return null;

          // Get all shape paths centered at (0, 0) - will be positioned via motion.g transform
          const shape1Path = SHAPES[timeline.shape1](0, 0, radius);
          const shape2Path = SHAPES[timeline.shape2](0, 0, radius);
          const shape3Path = timeline.shape3 ? SHAPES[timeline.shape3](0, 0, radius) : null;

          // Shared transition config for all shapes
          const shapeTransition = {
            duration: timeline.totalDuration,
            times: timeline.times,
            ease: 'easeInOut' as const,
            repeat: Infinity,
          };

          return (
            <motion.g
              key={index}
              initial={{
                x: timeline.x[0],
                y: (timeline.y[0] ?? 0) + centerY,
                scale: timeline.scale[0],
              }}
              animate={{
                x: timeline.x,
                y: timeline.y.map(yOffset => yOffset + centerY),
                scale: timeline.scale,
              }}
              transition={shapeTransition}
            >
              {/* Shape 1 (circle) - fades out during first morph */}
              <motion.path
                d={shape1Path}
                fill="var(--primary)"
                initial={{ opacity: 1, rotate: 0 }}
                animate={{
                  opacity: timeline.shape1Opacity,
                  rotate: timeline.rotate,
                }}
                transition={shapeTransition}
              />
              {/* Shape 2 (unique shape) - fades in during first morph, fades out during second morph */}
              <motion.path
                d={shape2Path}
                fill="var(--primary)"
                initial={{ opacity: 0, rotate: 0 }}
                animate={{
                  opacity: timeline.shape2Opacity,
                  rotate: timeline.rotate,
                }}
                transition={shapeTransition}
              />
              {/* Shape 3 (final shape) - fades in during second morph */}
              {shape3Path && timeline.shape3Opacity && (
                <motion.path
                  d={shape3Path}
                  fill="var(--primary)"
                  initial={{ opacity: 0, rotate: 0 }}
                  animate={{
                    opacity: timeline.shape3Opacity,
                    rotate: timeline.rotate,
                  }}
                  transition={shapeTransition}
                />
              )}
            </motion.g>
          );
        })}

        {/* Grid Lines - draw one at a time */}
        <AnimatedLine
          x1={250}
          y1={20}
          x2={250}
          y2={280}
          startTime={master.gridLinesStart}
          duration={master.gridLineDuration}
          totalDuration={master.totalDuration}
        />
        <AnimatedLine
          x1={350}
          y1={20}
          x2={350}
          y2={280}
          startTime={master.gridLinesStart + master.gridLineDuration}
          duration={master.gridLineDuration}
          totalDuration={master.totalDuration}
        />
        <AnimatedLine
          x1={170}
          y1={100}
          x2={430}
          y2={100}
          startTime={master.gridLinesStart + master.gridLineDuration * 2}
          duration={master.gridLineDuration}
          totalDuration={master.totalDuration}
        />
        <AnimatedLine
          x1={170}
          y1={200}
          x2={430}
          y2={200}
          startTime={master.gridLinesStart + master.gridLineDuration * 3}
          duration={master.gridLineDuration}
          totalDuration={master.totalDuration}
        />

        {/* Victory Line - diagonal through the three X's */}
        <AnimatedLine
          x1={180}
          y1={30}
          x2={420}
          y2={270}
          startTime={master.victoryLineStart}
          duration={master.victoryLineDuration}
          totalDuration={master.totalDuration}
          strokeWidth={8}
        />
      </svg>
    </div>
  );
};
