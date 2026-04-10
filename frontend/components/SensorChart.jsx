import { useMemo } from "react";
import dayjs from "dayjs";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import styled from "styled-components";

const Panel = styled.section`
  border-radius: ${({ theme }) => theme.radius};
  border: 1px solid ${({ theme }) => theme.colors.edge};
  background: linear-gradient(160deg, rgba(19, 25, 34, 0.94), rgba(11, 15, 23, 0.96));
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.05);
  padding: 1rem;
  min-height: 330px;
`;

const Title = styled.h3`
  margin: 0 0 0.8rem;
  font-size: 0.92rem;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: ${({ theme }) => theme.colors.textSecondary};
`;

const EmptyState = styled.div`
  min-height: 250px;
  display: grid;
  place-items: center;
  color: ${({ theme }) => theme.colors.textSecondary};
  font-size: 0.9rem;
`;

const SensorChart = ({ title, data, series }) => {
  const chartData = useMemo(() => {
    return data.map((row) => ({
      ...row,
      timeLabel: dayjs(row.timestamp).format("HH:mm:ss")
    }));
  }, [data]);

  return (
    <Panel>
      <Title>{title}</Title>

      {chartData.length === 0 ? (
        <EmptyState>Waiting for telemetry stream...</EmptyState>
      ) : (
        <ResponsiveContainer width="100%" height={270}>
          <LineChart data={chartData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
            <CartesianGrid stroke="rgba(255, 255, 255, 0.1)" strokeDasharray="2 6" />
            <XAxis
              dataKey="timeLabel"
              minTickGap={28}
              tick={{ fill: "#a6b0be", fontSize: 12, fontFamily: "Rajdhani" }}
              tickLine={false}
              axisLine={{ stroke: "rgba(255, 255, 255, 0.2)" }}
            />
            <YAxis
              tick={{ fill: "#a6b0be", fontSize: 12, fontFamily: "Rajdhani" }}
              tickLine={false}
              axisLine={{ stroke: "rgba(255, 255, 255, 0.2)" }}
              width={50}
            />
            <Tooltip
              contentStyle={{
                background: "#0b1018",
                border: "1px solid rgba(255, 255, 255, 0.2)",
                borderRadius: "10px",
                color: "#f7f9fc",
                boxShadow: "0 12px 30px rgba(0,0,0,0.45)"
              }}
              labelStyle={{ color: "#a6b0be" }}
            />
            <Legend wrapperStyle={{ color: "#a6b0be" }} />

            {series.map((lineSeries) => (
              <Line
                key={lineSeries.dataKey}
                type="monotone"
                dataKey={lineSeries.dataKey}
                name={lineSeries.name}
                stroke={lineSeries.color}
                strokeWidth={2.2}
                dot={false}
                isAnimationActive
                animationDuration={240}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      )}
    </Panel>
  );
};

export default SensorChart;
