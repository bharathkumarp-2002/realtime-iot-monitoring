import React from "react";
import ReactDOM from "react-dom/client";
import { ThemeProvider, createGlobalStyle } from "styled-components";
import App from "./App.jsx";

const theme = {
  colors: {
    canvas: "#05070a",
    canvasRaised: "#0f141a",
    card: "#10161f",
    edge: "rgba(255, 255, 255, 0.12)",
    edgeStrong: "rgba(255, 255, 255, 0.24)",
    textPrimary: "#f7f9fc",
    textSecondary: "#a6b0be",
    accent: "#ff2b2b",
    accentSoft: "#ff6b6b",
    accentCool: "#65dcff",
    success: "#31d7a0",
    warning: "#ffc857",
    danger: "#ff5252"
  },
  fonts: {
    body: '"Manrope", sans-serif',
    headline: '"Rajdhani", sans-serif',
    mono: '"Rajdhani", sans-serif'
  },
  radius: "18px",
  shadow: "0 30px 90px rgba(0, 0, 0, 0.52)"
};

const GlobalStyle = createGlobalStyle`
  :root {
    color-scheme: dark;
  }

  * {
    box-sizing: border-box;
  }

  html,
  body,
  #root {
    margin: 0;
    min-height: 100%;
  }

  body {
    position: relative;
    font-family: ${({ theme: activeTheme }) => activeTheme.fonts.body};
    color: ${({ theme: activeTheme }) => activeTheme.colors.textPrimary};
    background:
      radial-gradient(circle at 12% 8%, rgba(255, 43, 43, 0.17), transparent 34%),
      radial-gradient(circle at 86% 14%, rgba(101, 220, 255, 0.13), transparent 30%),
      linear-gradient(160deg, #030507 0%, #070a0f 48%, #0a1017 100%);
  }

  body::before {
    content: "";
    position: fixed;
    inset: 0;
    pointer-events: none;
    background:
      linear-gradient(to bottom, rgba(255, 255, 255, 0.025), transparent 30%),
      repeating-linear-gradient(
        90deg,
        rgba(255, 255, 255, 0.02) 0,
        rgba(255, 255, 255, 0.02) 1px,
        transparent 1px,
        transparent 84px
      );
    mask-image: linear-gradient(to bottom, rgba(0, 0, 0, 0.65), transparent 72%);
  }

  h1,
  h2,
  h3,
  h4 {
    font-family: ${({ theme: activeTheme }) => activeTheme.fonts.headline};
  }

  ::selection {
    background: rgba(255, 43, 43, 0.32);
    color: #ffffff;
  }
`;

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <ThemeProvider theme={theme}>
      <GlobalStyle />
      <App />
    </ThemeProvider>
  </React.StrictMode>
);
