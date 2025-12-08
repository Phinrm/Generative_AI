// src/theme.ts
import { createTheme } from "@mui/material/styles";

// Jac / Jaseci palette
const JAC_BG = "#0E0E0E";
const JAC_SIDEBAR = "#111111";
const JAC_ORANGE = "#F58F29";
const JAC_PURPLE = "#8E5CFF";

export const jacTheme = createTheme({
  palette: {
    mode: "dark",
    primary: {
      main: JAC_ORANGE,
    },
    secondary: {
      main: JAC_PURPLE,
    },
    background: {
      default: JAC_BG,
      paper: JAC_SIDEBAR,
    },
    text: {
      primary: "#FFFFFF",
      secondary: "rgba(255,255,255,0.7)",
    },
  },
  shape: {
    borderRadius: 18,
  },
  components: {
    MuiPaper: {
      styleOverrides: {
        root: {
          backdropFilter: "blur(24px)",
          backgroundImage:
            "linear-gradient(135deg, rgba(245,143,41,0.09), rgba(142,92,255,0.09))",
          border: "1px solid rgba(255,255,255,0.06)",
        },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundColor: JAC_BG,
          boxShadow: "0 0 40px rgba(0,0,0,0.6)",
          borderBottom: "1px solid rgba(255,255,255,0.08)",
        },
      },
    },
  },
});

// backwards-compat if something imports { theme }
export const theme = jacTheme;

// DEFAULT EXPORT – this is what your main.tsx is importing
export default jacTheme;
