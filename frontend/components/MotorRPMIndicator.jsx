import { useEffect, useRef, useState } from "react";
import styled from "styled-components";

const MAX_EXPECTED_RPM = 3000;
const BLADE_ANGLES = Array.from({ length: 6 }, (_, index) => index * 60);

const MotorPanel = styled.section`
  border-radius: ${({ theme }) => theme.radius};
  border: 1px solid ${({ theme }) => theme.colors.edgeStrong};
  background: linear-gradient(155deg, rgba(20, 25, 34, 0.92), rgba(10, 13, 19, 0.96));
  box-shadow: ${({ theme }) => theme.shadow};
  backdrop-filter: blur(14px);
  padding: 1.05rem;
  display: grid;
  gap: 0.95rem;
`;

const Header = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 0.9rem;
`;

const Title = styled.h3`
  margin: 0;
  font-size: 0.88rem;
  letter-spacing: 0.13em;
  text-transform: uppercase;
  color: ${({ theme }) => theme.colors.textSecondary};
`;

const RpmLabel = styled.p`
  margin: 0;
  font-family: ${({ theme }) => theme.fonts.headline};
  font-size: 1.25rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  color: ${({ theme }) => theme.colors.textPrimary};
`;

const Unit = styled.span`
  margin-left: 0.28rem;
  font-size: 0.72rem;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: ${({ theme }) => theme.colors.textSecondary};
`;

const MotorRow = styled.div`
  display: grid;
  grid-template-columns: minmax(220px, 300px) minmax(220px, 1fr);
  gap: 1rem;
  align-items: center;

  @media (max-width: 820px) {
    grid-template-columns: 1fr;
    justify-items: center;
  }
`;

const MotorShell = styled.div`
  width: min(100%, 290px);
  aspect-ratio: 1;
  padding: 0.85rem;
  border-radius: 20px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: linear-gradient(160deg, rgba(16, 21, 28, 0.96), rgba(7, 10, 15, 0.98));
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.07),
    0 0 36px rgba(101, 220, 255, ${({ $glow }) => $glow * 0.35});
`;

const MotorSvg = styled.svg`
  width: 100%;
  height: 100%;
`;

const Meta = styled.div`
  display: grid;
  gap: 0.7rem;
`;

const MetaLine = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.9rem;
  color: ${({ theme }) => theme.colors.textSecondary};
  font-size: 0.84rem;
`;

const MetaValue = styled.span`
  color: ${({ theme }) => theme.colors.textPrimary};
  font-family: ${({ theme }) => theme.fonts.mono};
  font-size: 0.95rem;
`;

const SpeedRail = styled.div`
  position: relative;
  width: 100%;
  height: 12px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.08);
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.16);
`;

const SpeedFill = styled.div`
  height: 100%;
  width: ${({ $fillPercent }) => `${$fillPercent}%`};
  background: linear-gradient(90deg, #34d399 0%, #65dcff 52%, #93c5fd 100%);
  transition: width 160ms linear;
`;

const ModePill = styled.span`
  justify-self: start;
  border-radius: 999px;
  padding: 0.38rem 0.72rem;
  border: 1px solid;
  font-size: 0.71rem;
  letter-spacing: 0.09em;
  text-transform: uppercase;
  font-family: ${({ theme }) => theme.fonts.mono};
  color: ${({ $mode }) => {
    if ($mode === "peak") {
      return "#d7e4ff";
    }

    if ($mode === "nominal") {
      return "#cdefff";
    }

    return "#c8efd9";
  }};
  background: ${({ $mode }) => {
    if ($mode === "peak") {
      return "rgba(147, 197, 253, 0.22)";
    }

    if ($mode === "nominal") {
      return "rgba(101, 220, 255, 0.18)";
    }

    return "rgba(52, 211, 153, 0.18)";
  }};
  border-color: ${({ $mode }) => {
    if ($mode === "peak") {
      return "rgba(147, 197, 253, 0.42)";
    }

    if ($mode === "nominal") {
      return "rgba(101, 220, 255, 0.42)";
    }

    return "rgba(52, 211, 153, 0.42)";
  }};
`;

const clampRpm = (rpm) => {
  if (!Number.isFinite(rpm)) {
    return 0;
  }

  return Math.max(0, rpm);
};

const getMode = (rpm) => {
  if (rpm >= 2200) {
    return "peak";
  }

  if (rpm >= 1000) {
    return "nominal";
  }

  return "idle";
};

const MotorRPMIndicator = ({ rpm }) => {
  const [visualState, setVisualState] = useState({
    angle: 0,
    visualRpm: 0,
    blurPx: 0,
    glow: 0.12
  });

  const targetRpmRef = useRef(clampRpm(rpm));
  const currentRpmRef = useRef(0);
  const angleRef = useRef(0);
  const frameRef = useRef(null);
  const prevTimeRef = useRef(0);

  useEffect(() => {
    targetRpmRef.current = clampRpm(rpm);
  }, [rpm]);

  useEffect(() => {
    const accelerationRpmPerSecond = 1100;
    const decelerationRpmPerSecond = 1600;

    const tick = (timestampMs) => {
      if (!prevTimeRef.current) {
        prevTimeRef.current = timestampMs;
      }

      const deltaSeconds = Math.min((timestampMs - prevTimeRef.current) / 1000, 0.06);
      prevTimeRef.current = timestampMs;

      const targetRpm = targetRpmRef.current;
      const currentRpm = currentRpmRef.current;
      const isAccelerating = targetRpm >= currentRpm;
      const maxStep = (isAccelerating ? accelerationRpmPerSecond : decelerationRpmPerSecond) * deltaSeconds;

      let nextRpm = currentRpm;
      const gap = targetRpm - currentRpm;
      if (Math.abs(gap) <= maxStep) {
        nextRpm = targetRpm;
      } else {
        nextRpm = currentRpm + Math.sign(gap) * maxStep;
      }

      if (targetRpm === 0 && nextRpm < 0.2) {
        nextRpm = 0;
      }

      currentRpmRef.current = nextRpm;

      const deltaAngle = ((nextRpm / 60) * 360 * deltaSeconds) % 360;
      angleRef.current = (angleRef.current + deltaAngle) % 360;

      const normalized = Math.min(nextRpm / MAX_EXPECTED_RPM, 1);
      const blurPx = normalized * 2.1;
      const glow = 0.12 + normalized * 0.35;

      setVisualState((previous) => {
        const rpmDelta = Math.abs(previous.visualRpm - nextRpm);
        const angleDelta = Math.abs(previous.angle - angleRef.current);
        if (rpmDelta < 0.05 && angleDelta < 0.1) {
          return previous;
        }

        return {
          angle: angleRef.current,
          visualRpm: nextRpm,
          blurPx,
          glow
        };
      });

      frameRef.current = requestAnimationFrame(tick);
    };

    frameRef.current = requestAnimationFrame(tick);

    return () => {
      if (frameRef.current) {
        cancelAnimationFrame(frameRef.current);
      }
    };
  }, []);

  const normalizedGaugeRpm = Math.min(visualState.visualRpm, MAX_EXPECTED_RPM);
  const fillPercent = (normalizedGaugeRpm / MAX_EXPECTED_RPM) * 100;
  const mode = getMode(visualState.visualRpm);
  const targetRpm = Math.max(0, Number(rpm) || 0);

  return (
    <MotorPanel>
      <Header>
        <Title>Motor RPM Visualizer</Title>
        <RpmLabel>
          {Math.round(visualState.visualRpm)}
          <Unit>rpm</Unit>
        </RpmLabel>
      </Header>

      <MotorRow>
        <MotorShell $glow={visualState.glow}>
          <MotorSvg viewBox="0 0 280 280" role="img" aria-label="Premium motor rotor indicator">
            <defs>
              <radialGradient id="motor-case" cx="50%" cy="50%" r="65%">
                <stop offset="0%" stopColor="#e8edf4" />
                <stop offset="35%" stopColor="#cfd7e1" />
                <stop offset="100%" stopColor="#7c8798" />
              </radialGradient>
              <radialGradient id="motor-core" cx="40%" cy="30%" r="75%">
                <stop offset="0%" stopColor="#f7f9fc" />
                <stop offset="55%" stopColor="#b0bdcf" />
                <stop offset="100%" stopColor="#6a7485" />
              </radialGradient>
              <linearGradient id="blade-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#f8fbff" />
                <stop offset="100%" stopColor="#8f9cb0" />
              </linearGradient>
            </defs>

            <circle cx="140" cy="140" r="134" fill="rgba(8, 12, 18, 0.95)" stroke="rgba(255,255,255,0.14)" strokeWidth="2" />
            <circle cx="140" cy="140" r="113" fill="url(#motor-case)" stroke="rgba(255,255,255,0.32)" strokeWidth="1.4" />
            <circle cx="140" cy="140" r="96" fill="url(#motor-core)" stroke="rgba(255,255,255,0.24)" strokeWidth="1.1" />

            <g
              transform={`rotate(${visualState.angle} 140 140)`}
              style={{ filter: `blur(${visualState.blurPx.toFixed(2)}px)` }}
            >
              {BLADE_ANGLES.map((angle) => (
                <g key={`blade-${angle}`} transform={`rotate(${angle} 140 140)`}>
                  <path
                    d="M140 67 C154 76, 168 95, 164 116 C149 108, 136 89, 140 67 Z"
                    fill="url(#blade-grad)"
                    opacity="0.92"
                  />
                </g>
              ))}
            </g>

            <circle cx="140" cy="140" r="42" fill="rgba(64, 76, 94, 0.68)" stroke="rgba(255,255,255,0.3)" strokeWidth="1" />
            <circle cx="140" cy="140" r="20" fill="#111923" stroke="rgba(255,255,255,0.25)" strokeWidth="1" />
            <circle cx="140" cy="140" r="7" fill="#cbd5e1" />

            {visualState.visualRpm > 200 ? (
              <circle
                cx="140"
                cy="140"
                r="74"
                fill="none"
                stroke="rgba(101,220,255,0.28)"
                strokeWidth="2"
                strokeDasharray="8 12"
                transform={`rotate(${visualState.angle * 1.25} 140 140)`}
              />
            ) : null}
          </MotorSvg>
        </MotorShell>

        <Meta>
          <MetaLine>
            <span>Target RPM</span>
            <MetaValue>{targetRpm.toFixed(1)}</MetaValue>
          </MetaLine>
          <MetaLine>
            <span>Aligned RPM</span>
            <MetaValue>{visualState.visualRpm.toFixed(1)}</MetaValue>
          </MetaLine>
          <MetaLine>
            <span>Motor State</span>
            <MetaValue>{visualState.visualRpm > 0 ? "Spinning" : "Stopped"}</MetaValue>
          </MetaLine>

          <SpeedRail>
            <SpeedFill $fillPercent={fillPercent} />
          </SpeedRail>

          <ModePill $mode={mode}>
            {mode === "peak" ? "Peak" : null}
            {mode === "nominal" ? "Nominal" : null}
            {mode === "idle" ? "Idle" : null}
          </ModePill>
        </Meta>
      </MotorRow>
    </MotorPanel>
  );
};

export default MotorRPMIndicator;
