import { useEffect, useMemo, useRef, useState } from "react";
import styled from "styled-components";

const GRAVITY = 9.81;
const WATTS_PER_HP = 746;

const Section = styled.section`
  border-radius: ${({ theme }) => theme.radius};
  border: 1px solid ${({ theme }) => theme.colors.edgeStrong};
  background: linear-gradient(160deg, rgba(18, 23, 31, 0.96), rgba(10, 13, 19, 0.98));
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.05);
  padding: 1rem;
  display: grid;
  gap: 0.85rem;
`;

const Header = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.8rem;
`;

const Heading = styled.div`
  display: grid;
  gap: 0.28rem;
`;

const Title = styled.h3`
  margin: 0;
  font-size: 0.9rem;
  letter-spacing: 0.13em;
  text-transform: uppercase;
  color: ${({ theme }) => theme.colors.textSecondary};
`;

const SubTitle = styled.p`
  margin: 0;
  font-size: 0.82rem;
  color: ${({ theme }) => theme.colors.textSecondary};
`;

const ControlRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
`;

const Input = styled.input`
  width: 125px;
  padding: 0.45rem 0.55rem;
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.24);
  background: rgba(255, 255, 255, 0.06);
  color: ${({ theme }) => theme.colors.textPrimary};
  font-family: ${({ theme }) => theme.fonts.mono};

  &::placeholder {
    color: rgba(255, 255, 255, 0.45);
  }
`;

const Button = styled.button`
  border: 1px solid ${({ $danger }) => ($danger ? "rgba(255, 43, 43, 0.45)" : "rgba(101, 220, 255, 0.45)")};
  border-radius: 999px;
  background: ${({ $danger }) => ($danger ? "rgba(255, 43, 43, 0.12)" : "rgba(101, 220, 255, 0.12)")};
  color: ${({ $danger }) => ($danger ? "#ffd6d6" : "#d8f6ff")};
  padding: 0.42rem 0.82rem;
  font-size: 0.74rem;
  letter-spacing: 0.09em;
  text-transform: uppercase;
  cursor: pointer;

  &:hover {
    background: ${({ $danger }) => ($danger ? "rgba(255, 43, 43, 0.2)" : "rgba(101, 220, 255, 0.2)")};
  }
`;

const TableWrap = styled.div`
  overflow-x: auto;
  border-radius: 14px;
  border: 1px solid rgba(255, 255, 255, 0.15);
`;

const Table = styled.table`
  width: 100%;
  min-width: 1520px;
  border-collapse: collapse;
  color: ${({ theme }) => theme.colors.textPrimary};
`;

const HeadCell = styled.th`
  padding: 0.66rem 0.52rem;
  border-bottom: 1px solid rgba(255, 255, 255, 0.18);
  border-right: 1px solid rgba(255, 255, 255, 0.14);
  text-align: center;
  font-size: 0.75rem;
  letter-spacing: 0.07em;
  text-transform: uppercase;
  color: ${({ theme }) => theme.colors.textSecondary};
  background: rgba(255, 255, 255, 0.04);

  &:last-child {
    border-right: none;
  }
`;

const BodyRow = styled.tr`
  background: ${({ $captured }) => ($captured ? "rgba(49, 215, 160, 0.1)" : "transparent")};
`;

const BodyCell = styled.td`
  padding: 0.54rem 0.46rem;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  border-right: 1px solid rgba(255, 255, 255, 0.08);
  text-align: center;
  font-size: 0.82rem;
  font-family: ${({ theme }) => theme.fonts.mono};

  &:last-child {
    border-right: none;
  }
`;

const SmallAction = styled.button`
  border: 1px solid rgba(255, 43, 43, 0.4);
  border-radius: 999px;
  background: rgba(255, 43, 43, 0.1);
  color: #ffd0d0;
  padding: 0.2rem 0.5rem;
  font-size: 0.68rem;
  cursor: pointer;
`;

const Note = styled.p`
  margin: 0;
  font-size: 0.8rem;
  color: ${({ theme }) => theme.colors.textSecondary};
`;

const toNumber = (value) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    return null;
  }

  return parsed;
};

const formatValue = (value, digits = 2) => {
  if (!Number.isFinite(value)) {
    return "--";
  }

  return value.toFixed(digits);
};

const formatTime = (timestamp) => {
  if (!timestamp) {
    return "--";
  }

  const parsed = new Date(timestamp);
  if (Number.isNaN(parsed.getTime())) {
    return "--";
  }

  return parsed.toLocaleTimeString();
};

const createSnapshot = (reading, targetAmp) => {
  const voltage = toNumber(reading.voltage);
  const current = toNumber(reading.current);
  const rpm = toNumber(reading.rpm);
  const torque = toNumber(reading.torque);
  const forceN = toNumber(reading.force);
  const inputPower = toNumber(reading.inputPower);
  const outputPower = toNumber(reading.outputPower);
  const efficiency = toNumber(reading.efficiency);

  const sensorS1 = toNumber(reading.s1 ?? reading.S1);
  const sensorS2 = toNumber(reading.s2 ?? reading.S2);

  const totalForceKgFromSensorForce = Number.isFinite(forceN) ? forceN / GRAVITY : null;
  const s1 = Number.isFinite(sensorS1) ? sensorS1 : 0;
  const s2 = Number.isFinite(sensorS2)
    ? sensorS2
    : Number.isFinite(totalForceKgFromSensorForce)
      ? s1 + totalForceKgFromSensorForce
      : null;

  const totalForceKg =
    Number.isFinite(s1) && Number.isFinite(s2)
      ? s2 - s1
      : totalForceKgFromSensorForce;

  return {
    targetAmp,
    voltage,
    current,
    s1,
    s2,
    totalForceKg,
    torque,
    rpm,
    inputPower,
    outputPower,
    outputPowerHp: Number.isFinite(outputPower) ? outputPower / WATTS_PER_HP : null,
    efficiency,
    timestamp: reading.timestamp
  };
};

const wasTargetReached = (previousCurrent, current, target) => {
  if (!Number.isFinite(current) || !Number.isFinite(target)) {
    return false;
  }

  if (Math.abs(current - target) <= 0.12) {
    return true;
  }

  if (!Number.isFinite(previousCurrent)) {
    return false;
  }

  const lower = Math.min(previousCurrent, current);
  const upper = Math.max(previousCurrent, current);
  return target >= lower && target <= upper;
};

const CustomAmpCaptureTable = ({ latestReading }) => {
  const [targetInput, setTargetInput] = useState("");
  const [targets, setTargets] = useState([]);
  const prevCurrentRef = useRef(null);

  const addTarget = () => {
    const targetAmp = toNumber(targetInput);

    if (!Number.isFinite(targetAmp) || targetAmp <= 0 || targetAmp > 100) {
      return;
    }

    setTargets((previous) => {
      if (previous.some((targetRow) => Math.abs(targetRow.targetAmp - targetAmp) < 0.01)) {
        return previous;
      }

      const next = [
        ...previous,
        {
          id: `${Date.now()}-${Math.random()}`,
          targetAmp,
          snapshot: null
        }
      ];

      next.sort((a, b) => a.targetAmp - b.targetAmp);
      return next;
    });

    setTargetInput("");
  };

  useEffect(() => {
    const current = toNumber(latestReading?.current);

    setTargets((previous) => {
      let changed = false;

      const next = previous.map((row) => {
        if (row.snapshot || !latestReading) {
          return row;
        }

        if (wasTargetReached(prevCurrentRef.current, current, row.targetAmp)) {
          changed = true;
          return {
            ...row,
            snapshot: createSnapshot(latestReading, row.targetAmp)
          };
        }

        return row;
      });

      return changed ? next : previous;
    });

    prevCurrentRef.current = current;
  }, [latestReading]);

  const capturedCount = useMemo(
    () => targets.filter((targetRow) => Boolean(targetRow.snapshot)).length,
    [targets]
  );

  return (
    <Section>
      <Header>
        <Heading>
          <Title>Custom Amp Trigger Table</Title>
          <SubTitle>
            Add any amp target at runtime. When current reaches it, full reading is captured ({capturedCount}/{targets.length}).
          </SubTitle>
        </Heading>

        <ControlRow>
          <Input
            type="number"
            value={targetInput}
            onChange={(event) => setTargetInput(event.target.value)}
            step="0.1"
            min="0"
            placeholder="Target amps"
          />
          <Button onClick={addTarget} type="button">
            Add Target
          </Button>
          <Button $danger onClick={() => setTargets([])} type="button">
            Clear All
          </Button>
        </ControlRow>
      </Header>

      <TableWrap>
        <Table>
          <thead>
            <tr>
              <HeadCell>Sl. No.</HeadCell>
              <HeadCell>Target current (amps)</HeadCell>
              <HeadCell>Captured current I<sub>L</sub> (amps)</HeadCell>
              <HeadCell>Supply voltage V (volts)</HeadCell>
              <HeadCell>S<sub>1</sub> (kg)</HeadCell>
              <HeadCell>S<sub>2</sub> (kg)</HeadCell>
              <HeadCell>Total force (S<sub>2</sub> - S<sub>1</sub>) (kg)</HeadCell>
              <HeadCell>Torque T (Nm)</HeadCell>
              <HeadCell>Speed N (RPM)</HeadCell>
              <HeadCell>Power input, P<sub>i</sub> (W)</HeadCell>
              <HeadCell>Power output, P<sub>o</sub> (W)</HeadCell>
              <HeadCell>Power output, P<sub>o</sub> (HP)</HeadCell>
              <HeadCell>Efficiency η (%)</HeadCell>
              <HeadCell>Captured at</HeadCell>
              <HeadCell>Action</HeadCell>
            </tr>
          </thead>
          <tbody>
            {targets.length === 0 ? (
              <BodyRow>
                <BodyCell colSpan={15}>Add a target amp value to start capturing.</BodyCell>
              </BodyRow>
            ) : (
              targets.map((row, index) => (
                <BodyRow key={row.id} $captured={Boolean(row.snapshot)}>
                  <BodyCell>{index + 1}</BodyCell>
                  <BodyCell>{formatValue(row.targetAmp, 2)}</BodyCell>
                  <BodyCell>{formatValue(row.snapshot?.current, 2)}</BodyCell>
                  <BodyCell>{formatValue(row.snapshot?.voltage, 0)}</BodyCell>
                  <BodyCell>{formatValue(row.snapshot?.s1, 2)}</BodyCell>
                  <BodyCell>{formatValue(row.snapshot?.s2, 2)}</BodyCell>
                  <BodyCell>{formatValue(row.snapshot?.totalForceKg, 2)}</BodyCell>
                  <BodyCell>{formatValue(row.snapshot?.torque, 3)}</BodyCell>
                  <BodyCell>{formatValue(row.snapshot?.rpm, 0)}</BodyCell>
                  <BodyCell>{formatValue(row.snapshot?.inputPower, 0)}</BodyCell>
                  <BodyCell>{formatValue(row.snapshot?.outputPower, 2)}</BodyCell>
                  <BodyCell>{formatValue(row.snapshot?.outputPowerHp, 2)}</BodyCell>
                  <BodyCell>{formatValue(row.snapshot?.efficiency, 2)}</BodyCell>
                  <BodyCell>{formatTime(row.snapshot?.timestamp)}</BodyCell>
                  <BodyCell>
                    <SmallAction
                      type="button"
                      onClick={() =>
                        setTargets((previous) =>
                          previous.filter((previousRow) => previousRow.id !== row.id)
                        )
                      }
                    >
                      Remove
                    </SmallAction>
                  </BodyCell>
                </BodyRow>
              ))
            )}
          </tbody>
        </Table>
      </TableWrap>

      <Note>
        Tip: If exact current is skipped between samples, crossing detection still captures the row.
      </Note>
    </Section>
  );
};

export default CustomAmpCaptureTable;
