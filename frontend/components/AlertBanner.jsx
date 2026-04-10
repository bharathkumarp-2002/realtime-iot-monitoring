import styled from "styled-components";

const BannerWrapper = styled.section`
  display: grid;
  gap: 0.75rem;
`;

const BadgeRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 0.55rem;
`;

const Pill = styled.span`
  border-radius: 999px;
  padding: 0.4rem 0.75rem;
  font-size: 0.75rem;
  letter-spacing: 0.07em;
  text-transform: uppercase;
  border: 1px solid;
  font-family: "IBM Plex Mono", monospace;
  color: ${({ $severity }) => {
    if ($severity === "danger") {
      return "#ff9d9d";
    }

    if ($severity === "warning") {
      return "#ffcf8b";
    }

    if ($severity === "connected") {
      return "#7af1de";
    }

    return "#9db0bc";
  }};
  background: ${({ $severity }) => {
    if ($severity === "danger") {
      return "rgba(255, 82, 82, 0.15)";
    }

    if ($severity === "warning") {
      return "rgba(255, 179, 71, 0.14)";
    }

    if ($severity === "connected") {
      return "rgba(45, 212, 191, 0.16)";
    }

    return "rgba(116, 145, 164, 0.16)";
  }};
  border-color: ${({ $severity }) => {
    if ($severity === "danger") {
      return "rgba(255, 82, 82, 0.5)";
    }

    if ($severity === "warning") {
      return "rgba(255, 179, 71, 0.5)";
    }

    if ($severity === "connected") {
      return "rgba(45, 212, 191, 0.45)";
    }

    return "rgba(116, 145, 164, 0.45)";
  }};
`;

const AlertCard = styled.article`
  border-radius: ${({ theme }) => theme.radius};
  border: 1px solid
    ${({ $severity }) =>
      $severity === "danger" ? "rgba(255, 82, 82, 0.5)" : "rgba(255, 179, 71, 0.5)"};
  background: ${({ $severity }) =>
    $severity === "danger" ? "rgba(85, 18, 18, 0.45)" : "rgba(87, 58, 13, 0.45)"};
  padding: 0.9rem 1rem;
`;

const AlertTitle = styled.h4`
  margin: 0;
  font-size: 0.9rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
`;

const AlertMessage = styled.p`
  margin: 0.45rem 0 0;
  color: ${({ theme }) => theme.colors.textSecondary};
  font-size: 0.92rem;
`;

const AlertBanner = ({ alerts, isConnected, lastError }) => {
  return (
    <BannerWrapper>
      <BadgeRow>
        <Pill $severity={isConnected ? "connected" : "warning"}>
          Socket {isConnected ? "online" : "reconnecting"}
        </Pill>

        {alerts.map((alert) => (
          <Pill key={alert.id} $severity={alert.severity}>
            {alert.label}
          </Pill>
        ))}
      </BadgeRow>

      {alerts.map((alert) => (
        <AlertCard key={`${alert.id}-card`} $severity={alert.severity}>
          <AlertTitle>{alert.label}</AlertTitle>
          <AlertMessage>{alert.message}</AlertMessage>
        </AlertCard>
      ))}

      {lastError ? (
        <AlertCard $severity="warning">
          <AlertTitle>Socket Error</AlertTitle>
          <AlertMessage>{lastError}</AlertMessage>
        </AlertCard>
      ) : null}
    </BannerWrapper>
  );
};

export default AlertBanner;
