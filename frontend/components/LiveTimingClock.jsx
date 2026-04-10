import { useEffect, useMemo, useState } from "react";
import styled from "styled-components";

const ClockCard = styled.section`
  min-width: min(100%, 430px);
  border-radius: 18px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  background: linear-gradient(150deg, rgba(8, 11, 17, 0.9), rgba(5, 8, 12, 0.95));
  padding: 0.7rem 0.85rem;
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 0.85rem;
  box-shadow:
    0 16px 45px rgba(0, 0, 0, 0.42),
    inset 0 1px 0 rgba(255, 255, 255, 0.06);
`;

const BrandPlaque = styled.div`
  width: 74px;
  aspect-ratio: 1;
  border-radius: 14px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  display: grid;
  grid-template-rows: 1fr 1fr;
  overflow: hidden;
  background: rgba(14, 20, 28, 0.9);
`;

const PlaqueTop = styled.div`
  display: grid;
  place-items: center;
  font-family: ${({ theme }) => theme.fonts.headline};
  font-weight: 700;
  letter-spacing: 0.08em;
  color: #f3f9ff;
  background: linear-gradient(120deg, #00a96d, #15bb83);
`;

const PlaqueBottom = styled.div`
  display: grid;
  place-items: center;
  font-family: ${({ theme }) => theme.fonts.headline};
  font-weight: 700;
  letter-spacing: 0.08em;
  color: #ffecec;
  background: linear-gradient(120deg, #ce1111, #ff3f3f);
`;

const TimingInfo = styled.div`
  display: grid;
  gap: 0.32rem;
`;

const TimingRow = styled.div`
  display: grid;
  grid-template-columns: auto auto;
  align-items: baseline;
  column-gap: 0.72rem;
`;

const Label = styled.span`
  color: ${({ theme }) => theme.colors.textSecondary};
  font-size: 0.78rem;
  letter-spacing: 0.13em;
  text-transform: uppercase;
`;

const LabelPrimary = styled(Label)`
  color: #ffffff;
`;

const Value = styled.span`
  font-family: ${({ theme }) => theme.fonts.headline};
  color: ${({ theme }) => theme.colors.textPrimary};
  font-size: 1.18rem;
  font-weight: 700;
  letter-spacing: 0.04em;
`;

const WatchShell = styled.div`
  position: relative;
  width: 95px;
  aspect-ratio: 1;
  border-radius: 50%;
  border: 6px solid #b80f0f;
  background: radial-gradient(circle at 38% 34%, #fbfcff, #cad0d8 62%, #8f97a2 100%);
  box-shadow:
    inset 0 0 0 2px rgba(255, 255, 255, 0.6),
    0 8px 20px rgba(0, 0, 0, 0.4);
`;

const Tick = styled.span`
  position: absolute;
  top: 50%;
  left: 50%;
  width: ${({ $major }) => ($major ? "3px" : "1.2px")};
  height: ${({ $major }) => ($major ? "10px" : "6px")};
  transform-origin: center -41px;
  transform: translate(-50%, -50%) rotate(${({ $angle }) => `${$angle}deg`});
  background: rgba(18, 23, 31, 0.84);
`;

const Pin = styled.div`
  position: absolute;
  top: 50%;
  left: 50%;
  width: 9px;
  height: 9px;
  border-radius: 50%;
  transform: translate(-50%, -50%);
  background: #cc1111;
  box-shadow: 0 0 0 2px rgba(17, 25, 34, 0.44);
`;

const Hand = styled.div`
  position: absolute;
  top: 50%;
  left: 50%;
  width: ${({ $width }) => `${$width}px`};
  height: ${({ $length }) => `${$length}px`};
  border-radius: 999px;
  transform-origin: 50% calc(100% - 3px);
  transform: translate(-50%, -100%) rotate(${({ $angle }) => `${$angle}deg`});
  background: ${({ $color }) => $color};
`;

const pad = (value) => String(value).padStart(2, "0");

const formatLocalClock = (date) => {
  const hh = pad(date.getHours());
  const mm = pad(date.getMinutes());
  return `${hh}:${mm}`;
};

const formatTrackTime = (elapsedSeconds) => {
  const minutes = Math.floor(elapsedSeconds / 60);
  const seconds = elapsedSeconds % 60;
  return `${pad(minutes)}:${pad(seconds)}`;
};

const LiveTimingClock = () => {
  const [now, setNow] = useState(() => new Date());
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    const startedAt = Date.now();

    const interval = setInterval(() => {
      setNow(new Date());
      setElapsedSeconds(Math.floor((Date.now() - startedAt) / 1000));
    }, 1000);

    return () => {
      clearInterval(interval);
    };
  }, []);

  const handAngles = useMemo(() => {
    const secondAngle = now.getSeconds() * 6;
    const minuteAngle = now.getMinutes() * 6 + now.getSeconds() * 0.1;
    const hourAngle = (now.getHours() % 12) * 30 + now.getMinutes() * 0.5;

    return {
      secondAngle,
      minuteAngle,
      hourAngle
    };
  }, [now]);

  const ticks = useMemo(
    () => Array.from({ length: 60 }, (_, index) => ({ angle: index * 6, major: index % 5 === 0 })),
    []
  );

  return (
    <ClockCard>
      <BrandPlaque>
        <PlaqueTop>LAB</PlaqueTop>
        <PlaqueBottom>TIME</PlaqueBottom>
      </BrandPlaque>

      <TimingInfo>
        <TimingRow>
          <LabelPrimary>My Time</LabelPrimary>
          <Value>{formatLocalClock(now)}</Value>
        </TimingRow>
        <TimingRow>
          <Label>Track Time</Label>
          <Value>{formatTrackTime(elapsedSeconds)}</Value>
        </TimingRow>
      </TimingInfo>

      <WatchShell>
        {ticks.map((tick) => (
          <Tick key={tick.angle} $angle={tick.angle} $major={tick.major} />
        ))}
        <Hand $width={3} $length={23} $angle={handAngles.hourAngle} $color="#1b2734" />
        <Hand $width={2.6} $length={32} $angle={handAngles.minuteAngle} $color="#0f1f31" />
        <Hand $width={1.8} $length={36} $angle={handAngles.secondAngle} $color="#cc1111" />
        <Pin />
      </WatchShell>
    </ClockCard>
  );
};

export default LiveTimingClock;
