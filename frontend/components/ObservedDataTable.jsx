import { useEffect, useMemo, useState } from "react";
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
  gap: 0.8rem;
`;

const Header = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  flex-wrap: wrap;
`;

const Heading = styled.div`
  display: grid;
  gap: 0.3rem;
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

const ResetButton = styled.button`
  border: 1px solid rgba(255, 43, 43, 0.45);
  border-radius: 999px;
  background: rgba(255, 43, 43, 0.12);
  color: #ffd6d6;
  padding: 0.45rem 0.85rem;
  font-size: 0.74rem;
  text-transform: uppercase;
  letter-spacing: 0.09em;
  cursor: pointer;

  &:hover {
    background: rgba(255, 43, 43, 0.2);
  }
`;

const TableWrap = styled.div`
  overflow-x: auto;
  border-radius: 14px;
  border: 1px solid rgba(255, 255, 255, 0.15);
`;

const Table = styled.table`
  width: 100%;
  min-width: 1400px;
  border-collapse: collapse;
  color: ${({ theme }) => theme.colors.textPrimary};
`;

const HeadCell = styled.th`
  padding: 0.68rem 0.55rem;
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
  background: ${({ $captured }) => ($captured ? "rgba(101, 220, 255, 0.07)" : "transparent")};
`;

const BodyCell = styled.td`
  padding: 0.56rem 0.48rem;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  border-right: 1px solid rgba(255, 255, 255, 0.08);
  text-align: center;
  font-size: 0.83rem;
  font-family: ${({ theme }) => theme.fonts.mono};

  &:last-child {
    border-right: none;
  }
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

const createSnapshot = (reading, amp) => {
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
    amp,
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

const ObservedDataTable = ({ readings, maxAmp = 12 }) => {
  const [capturedByAmp, setCapturedByAmp] = useState({});

  useEffect(() => {
    if (!Array.isArray(readings) || readings.length === 0) {
      return;
    }

    setCapturedByAmp((previous) => {
      let next = previous;

      for (const reading of readings) {
        const current = toNumber(reading.current);
        if (!Number.isFinite(current)) {
          continue;
        }

        const amp = Math.round(current);
        if (amp < 1 || amp > maxAmp) {
          continue;
        }

        if (!next[amp]) {
          if (next === previous) {
            next = { ...previous };
          }

          next[amp] = createSnapshot(reading, amp);
        }
      }

      return next;
    });
  }, [readings, maxAmp]);

  const rows = useMemo(() => {
    return Array.from({ length: maxAmp }, (_, index) => {
      const amp = index + 1;
      return {
        slNo: index + 1,
        amp,
        snapshot: capturedByAmp[amp] ?? null
      };
    });
  }, [capturedByAmp, maxAmp]);

  const capturedCount = useMemo(
    () => rows.filter((row) => row.snapshot !== null).length,
    [rows]
  );

  return (
    <Section>
      <Header>
        <Heading>
          <Title>Data Observed and Processed</Title>
          <SubTitle>
            Auto-captures first reading at each 1A load step ({capturedCount}/{maxAmp} captured)
          </SubTitle>
        </Heading>

        <ResetButton onClick={() => setCapturedByAmp({})} type="button">
          Reset Table
        </ResetButton>
      </Header>

      <TableWrap>
        <Table>
          <thead>
            <tr>
              <HeadCell>Sl. No.</HeadCell>
              <HeadCell>Supply voltage V (volts)</HeadCell>
              <HeadCell>Load current I<sub>L</sub> (amps)</HeadCell>
              <HeadCell>S<sub>1</sub> (kg)</HeadCell>
              <HeadCell>S<sub>2</sub> (kg)</HeadCell>
              <HeadCell>Total force (S<sub>2</sub> - S<sub>1</sub>) (kg)</HeadCell>
              <HeadCell>Torque T (Nm)</HeadCell>
              <HeadCell>Speed N (RPM)</HeadCell>
              <HeadCell>Power input, P<sub>i</sub> (W)</HeadCell>
              <HeadCell>Power output, P<sub>o</sub> (W)</HeadCell>
              <HeadCell>Power output, P<sub>o</sub> (HP)</HeadCell>
              <HeadCell>Efficiency η (%)</HeadCell>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <BodyRow key={row.amp} $captured={Boolean(row.snapshot)}>
                <BodyCell>{row.slNo}</BodyCell>
                <BodyCell>{formatValue(row.snapshot?.voltage, 0)}</BodyCell>
                <BodyCell>{formatValue(row.amp, 0)}</BodyCell>
                <BodyCell>{formatValue(row.snapshot?.s1, 2)}</BodyCell>
                <BodyCell>{formatValue(row.snapshot?.s2, 2)}</BodyCell>
                <BodyCell>{formatValue(row.snapshot?.totalForceKg, 2)}</BodyCell>
                <BodyCell>{formatValue(row.snapshot?.torque, 3)}</BodyCell>
                <BodyCell>{formatValue(row.snapshot?.rpm, 0)}</BodyCell>
                <BodyCell>{formatValue(row.snapshot?.inputPower, 0)}</BodyCell>
                <BodyCell>{formatValue(row.snapshot?.outputPower, 2)}</BodyCell>
                <BodyCell>{formatValue(row.snapshot?.outputPowerHp, 2)}</BodyCell>
                <BodyCell>{formatValue(row.snapshot?.efficiency, 2)}</BodyCell>
              </BodyRow>
            ))}
          </tbody>
        </Table>
      </TableWrap>

      <Note>
        S<sub>1</sub> and S<sub>2</sub> are auto-derived when not directly available from sensor payload.
      </Note>
    </Section>
  );
};

export default ObservedDataTable;
