import { useEffect, useMemo, useState } from "react";
import styled from "styled-components";
import AlertBanner from "../components/AlertBanner.jsx";
import CustomAmpCaptureTable from "../components/CustomAmpCaptureTable.jsx";
import MetricCard from "../components/MetricCard.jsx";
import MotorRPMIndicator from "../components/MotorRPMIndicator.jsx";
import ObservedDataTable from "../components/ObservedDataTable.jsx";
import SensorChart from "../components/SensorChart.jsx";
import useAlerts from "../hooks/useAlerts.js";
import useSensorData from "../hooks/useSensorData.js";
import useSocket from "../hooks/useSocket.js";
import { fetchSensorHistory } from "../services/apiService.js";

const configuredBufferSize = Number(import.meta.env.VITE_BUFFER_SIZE ?? 100);
const bufferSize = Number.isInteger(configuredBufferSize)
  ? Math.min(Math.max(configuredBufferSize, 50), 100)
  : 100;

const configuredSafeCurrent = Number(import.meta.env.VITE_SAFE_CURRENT_LIMIT ?? 6);
const safeCurrentLimit = Number.isFinite(configuredSafeCurrent)
  ? configuredSafeCurrent
  : 6;

const electricalSeries = [
  { dataKey: "voltage", name: "Voltage (V)", color: "#36c3ff" },
  { dataKey: "current", name: "Current (A)", color: "#ffb347" },
  { dataKey: "inputPower", name: "Input Power (W)", color: "#9d8cff" },
  { dataKey: "outputPower", name: "Output Power (W)", color: "#2dd4bf" }
];

const mechanicalSeries = [
  { dataKey: "rpm", name: "RPM", color: "#f97794" },
  { dataKey: "torque", name: "Torque (N·m)", color: "#fdd365" },
  { dataKey: "force", name: "Force (N)", color: "#6ee7ff" },
  { dataKey: "efficiency", name: "Efficiency (%)", color: "#b4ff7d" }
];

const Page = styled.main`
  width: min(1380px, calc(100vw - 2rem));
  margin: 0 auto;
  padding: 1.35rem 0 2.2rem;
  display: grid;
  gap: 1.1rem;
`;

const Header = styled.header`
  position: relative;
  isolation: isolate;
  overflow: hidden;
  border-radius: ${({ theme }) => theme.radius};
  border: 1px solid ${({ theme }) => theme.colors.edgeStrong};
  background: linear-gradient(145deg, rgba(18, 22, 30, 0.92), rgba(10, 13, 18, 0.96));
  backdrop-filter: blur(14px);
  box-shadow: ${({ theme }) => theme.shadow};
  padding: 1.3rem;
  display: flex;
  flex-wrap: wrap;
  gap: 1.1rem;
  align-items: flex-end;
  justify-content: space-between;
`;

const HeaderLight = styled.div`
  position: absolute;
  inset: -60% auto auto -15%;
  width: 60%;
  aspect-ratio: 1;
  pointer-events: none;
  z-index: -1;
  background: radial-gradient(circle, rgba(255, 43, 43, 0.28), transparent 60%);
`;

const HeaderEdge = styled.div`
  position: absolute;
  inset: 0 0 auto 0;
  height: 4px;
  background: linear-gradient(90deg, #ff2b2b 0%, #ff8a8a 36%, #65dcff 100%);
`;

const HeadingBlock = styled.div`
  display: grid;
  gap: 0.5rem;
`;

const Eyebrow = styled.p`
  margin: 0;
  font-family: ${({ theme }) => theme.fonts.mono};
  color: ${({ theme }) => theme.colors.textSecondary};
  font-size: 0.82rem;
  text-transform: uppercase;
  letter-spacing: 0.12em;
`;

const Title = styled.h1`
  margin: 0;
  font-size: clamp(1.45rem, 2.45vw, 2.45rem);
  line-height: 1;
  letter-spacing: 0.03em;
`;

const SubTitle = styled.p`
  margin: 0;
  color: ${({ theme }) => theme.colors.textSecondary};
  font-size: 0.95rem;
`;

const LiveMeta = styled.div`
  margin-top: 0.25rem;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.55rem;
`;

const LiveTag = styled.span`
  border-radius: 999px;
  padding: 0.35rem 0.72rem;
  border: 1px solid rgba(255, 255, 255, 0.2);
  color: ${({ theme }) => theme.colors.textSecondary};
  background: rgba(255, 255, 255, 0.06);
  font-family: ${({ theme }) => theme.fonts.mono};
  font-size: 0.74rem;
  letter-spacing: 0.09em;
  text-transform: uppercase;
`;

const StatusGroup = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 0.65rem;
`;

const StatusBadge = styled.span`
  border-radius: 999px;
  padding: 0.5rem 0.88rem;
  border: 1px solid
    ${({ $connected }) =>
      $connected ? "rgba(49, 215, 160, 0.55)" : "rgba(255, 43, 43, 0.55)"};
  color: ${({ $connected }) => ($connected ? "#80f1cb" : "#ffb4b4")};
  background: ${({ $connected }) =>
    $connected ? "rgba(49, 215, 160, 0.13)" : "rgba(255, 43, 43, 0.13)"};
  font-size: 0.74rem;
  text-transform: uppercase;
  letter-spacing: 0.11em;
  font-family: ${({ theme }) => theme.fonts.mono};
`;

const MetricGrid = styled.section`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(182px, 1fr));
  gap: 0.85rem;
`;

const ChartGrid = styled.section`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(360px, 1fr));
  gap: 1rem;
`;

const Notice = styled.div`
  border-radius: ${({ theme }) => theme.radius};
  border: 1px solid rgba(255, 43, 43, 0.35);
  background: linear-gradient(135deg, rgba(120, 19, 24, 0.36), rgba(42, 13, 13, 0.5));
  color: #ffd3d3;
  padding: 0.9rem 1rem;
  font-size: 0.9rem;
`;

const Dashboard = () => {
  const [bootstrapError, setBootstrapError] = useState(null);
  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const { readings, latestReading, setInitialHistory, appendReading } =
    useSensorData(bufferSize);

  const { isConnected, lastError } = useSocket({ onSensorUpdate: appendReading });
  const alerts = useAlerts(latestReading, safeCurrentLimit);

  useEffect(() => {
    let isMounted = true;

    const bootstrapHistory = async () => {
      try {
        const history = await fetchSensorHistory(bufferSize);
        if (!isMounted) {
          return;
        }

        setInitialHistory(history);
        setBootstrapError(null);
      } catch (error) {
        if (!isMounted) {
          return;
        }

        const message =
          error?.response?.data?.error ?? error?.message ?? "Failed to bootstrap history.";
        setBootstrapError(message);
      } finally {
        if (isMounted) {
          setIsBootstrapping(false);
        }
      }
    };

    void bootstrapHistory();

    return () => {
      isMounted = false;
    };
  }, [setInitialHistory]);

  const metricCards = useMemo(() => {
    return [
      {
        key: "voltage",
        title: "Voltage",
        value: latestReading?.voltage,
        unit: "V",
        status: "normal"
      },
      {
        key: "current",
        title: "Current",
        value: latestReading?.current,
        unit: "A",
        status:
          latestReading && latestReading.current > safeCurrentLimit ? "danger" : "normal"
      },
      {
        key: "rpm",
        title: "RPM",
        value: latestReading?.rpm,
        unit: "rpm",
        status: "normal"
      },
      {
        key: "torque",
        title: "Torque",
        value: latestReading?.torque,
        unit: "N·m",
        status: "normal"
      },
      {
        key: "input-power",
        title: "Input Power",
        value: latestReading?.inputPower,
        unit: "W",
        status: "normal"
      },
      {
        key: "output-power",
        title: "Output Power",
        value: latestReading?.outputPower,
        unit: "W",
        status: "normal"
      },
      {
        key: "efficiency",
        title: "Efficiency",
        value: latestReading?.efficiency,
        unit: "%",
        status: latestReading && latestReading.efficiency < 60 ? "warning" : "normal"
      }
    ];
  }, [latestReading]);

  return (
    <Page>
      <Header>
        <HeaderLight />
        <HeaderEdge />
        <HeadingBlock>
          <Eyebrow>Sri Eshwar College Of Engineering</Eyebrow>
          <Title>Electromechanical Real-Time Monitoring</Title>
          <SubTitle>
            Rolling window: {bufferSize} points | Safe current limit: {safeCurrentLimit} A
          </SubTitle>
          <LiveMeta>
            <LiveTag>Live RPM {Math.round(latestReading?.rpm ?? 0)}</LiveTag>
            <LiveTag>Torque {(latestReading?.torque ?? 0).toFixed(2)} N·m</LiveTag>
            <LiveTag>Efficiency {(latestReading?.efficiency ?? 0).toFixed(1)}%</LiveTag>
          </LiveMeta>
        </HeadingBlock>

        <StatusGroup>
          <StatusBadge $connected={isConnected}>
            {isConnected ? "Socket Live" : "Socket Reconnecting"}
          </StatusBadge>
          <StatusBadge $connected={readings.length > 0}>
            Buffer {readings.length}/{bufferSize}
          </StatusBadge>
        </StatusGroup>
      </Header>

      {bootstrapError ? <Notice>History bootstrap warning: {bootstrapError}</Notice> : null}
      {isBootstrapping && readings.length === 0 ? (
        <Notice>Bootstrapping historical telemetry window...</Notice>
      ) : null}

      <AlertBanner alerts={alerts} isConnected={isConnected} lastError={lastError} />

      <MetricGrid>
        {metricCards.map((metric) => (
          <MetricCard
            key={metric.key}
            title={metric.title}
            value={metric.value}
            unit={metric.unit}
            status={metric.status}
          />
        ))}
      </MetricGrid>

      <MotorRPMIndicator rpm={latestReading?.rpm ?? 0} />

      <ChartGrid>
        <SensorChart title="Electrical Metrics" data={readings} series={electricalSeries} />
        <SensorChart title="Mechanical Metrics" data={readings} series={mechanicalSeries} />
      </ChartGrid>

      <ObservedDataTable readings={readings} maxAmp={12} />

      <CustomAmpCaptureTable latestReading={latestReading} />
    </Page>
  );
};

export default Dashboard;
