import styled from "styled-components";

const statusColorMap = {
  normal: "#65dcff",
  warning: "#ffc857",
  danger: "#ff5252"
};

const Card = styled.article`
  position: relative;
  overflow: hidden;
  border-radius: ${({ theme }) => theme.radius};
  border: 1px solid ${({ theme }) => theme.colors.edge};
  background: linear-gradient(145deg, rgba(19, 25, 34, 0.94), rgba(11, 15, 22, 0.96));
  backdrop-filter: blur(10px);
  padding: 1rem 1.1rem;
  min-height: 122px;

  &::after {
    content: "";
    position: absolute;
    inset: 0;
    pointer-events: none;
    background: linear-gradient(to bottom, rgba(255, 255, 255, 0.06), transparent 55%);
    opacity: 0.5;
  }
`;

const StatusEdge = styled.div`
  position: absolute;
  inset: 0 auto 0 0;
  width: 5px;
  background: ${({ $status }) => statusColorMap[$status] ?? statusColorMap.normal};
`;

const Label = styled.h3`
  margin: 0;
  font-size: 0.82rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: ${({ theme }) => theme.colors.textSecondary};
`;

const ValueRow = styled.div`
  margin-top: 0.8rem;
  display: flex;
  align-items: baseline;
  gap: 0.5rem;
`;

const Value = styled.p`
  margin: 0;
  font-family: ${({ theme }) => theme.fonts.headline};
  font-size: clamp(1.55rem, 3.3vw, 2.4rem);
  line-height: 0.95;
  font-weight: 700;
  letter-spacing: 0.02em;
`;

const Unit = styled.span`
  font-family: ${({ theme }) => theme.fonts.mono};
  font-size: 0.88rem;
  color: ${({ theme }) => theme.colors.textSecondary};
`;

const formatMetricValue = (value) => {
  if (!Number.isFinite(value)) {
    return "--";
  }

  const abs = Math.abs(value);

  if (abs >= 1000) {
    return value.toLocaleString(undefined, { maximumFractionDigits: 1 });
  }

  if (abs >= 100) {
    return value.toFixed(1);
  }

  return value.toFixed(2);
};

const MetricCard = ({ title, value, unit, status = "normal" }) => {
  return (
    <Card>
      <StatusEdge $status={status} />
      <Label>{title}</Label>
      <ValueRow>
        <Value>{formatMetricValue(value)}</Value>
        <Unit>{unit}</Unit>
      </ValueRow>
    </Card>
  );
};

export default MetricCard;
