// src/layout/AppShell.tsx
import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  AppBar,
  Toolbar,
  Typography,
  CssBaseline,
  Box,
  IconButton,
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Divider,
  Avatar,
  Chip,
  Badge,
  Button,
  Snackbar,
  Alert,
  Tooltip,
  useMediaQuery,
} from "@mui/material";
import {
  Menu as MenuIcon,
  Dashboard as DashboardIcon,
  CalendarMonth as CalendarIcon,
  VideoCameraFront as VideoIcon,
  Chat as ChatIcon,
  Quiz as QuizIcon,
  Insights as InsightsIcon,
  Person as PersonIcon,
  School as SchoolIcon,
  Notifications as NotificationsIcon,
} from "@mui/icons-material";
import { Role } from "../types";

const drawerWidth = 260;

// Jac / Jaseci brand colors
const JAC_BG = "#0E0E0E";
const JAC_SIDEBAR = "#111111";
const JAC_ORANGE = "#F58F29";

const navItems = [
  { label: "Dashboard", icon: <DashboardIcon />, path: "/" },
  { label: "Virtual Classroom", icon: <VideoIcon />, path: "/classroom" },
  { label: "Schedule", icon: <CalendarIcon />, path: "/schedule" },
  { label: "Subjects", icon: <SchoolIcon />, path: "/subjects" },
  { label: "AI Assistant", icon: <ChatIcon />, path: "/ai" },
  { label: "Quizzes", icon: <QuizIcon />, path: "/quizzes" },
  { label: "Analytics", icon: <InsightsIcon />, path: "/analytics" },
  { label: "Profile", icon: <PersonIcon />, path: "/profile" },
];

interface AppShellProps {
  children: React.ReactNode;
  role: Role;
  setRole: (r: Role) => void;
}

const AppShell: React.FC<AppShellProps> = ({ children, role, setRole }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const isSmUp = useMediaQuery("(min-width:900px)");
  const location = useLocation();

  const handleDrawerToggle = () => setMobileOpen(!mobileOpen);

  const drawer = (
    <Box
      sx={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
        color: "white",
        bgcolor: JAC_SIDEBAR,
      }}
    >
      {/* Brand / user block */}
      <Box sx={{ p: 2, display: "flex", alignItems: "center", gap: 1 }}>
        <Avatar
          sx={{
            bgcolor: JAC_ORANGE,
            width: 32,
            height: 32,
            fontWeight: 700,
          }}
        >
          J
        </Avatar>
        <Box>
          <Typography variant="subtitle1" fontWeight={700}>
            Jac Tutor
          </Typography>
          <Chip
            label={role}
            size="small"
            color="default"
            variant="outlined"
            sx={{
              borderColor: "rgba(255,255,255,0.3)",
              color: "rgba(255,255,255,0.8)",
              height: 22,
            }}
          />
        </Box>
      </Box>

      <Divider sx={{ borderColor: "rgba(255,255,255,0.08)" }} />

      {/* NAV ITEMS */}
      <List sx={{ flexGrow: 1, py: 1 }}>
        {navItems.map((item) => {
          const selected = location.pathname === item.path;
          return (
            <ListItem key={item.label} disablePadding>
              <ListItemButton
                component={Link}
                to={item.path}
                selected={selected}
                sx={{
                  borderLeft: selected
                    ? `3px solid ${JAC_ORANGE}`
                    : "3px solid transparent",
                  pl: selected ? 1.5 : 2,
                  "&.Mui-selected": {
                    bgcolor: "rgba(245,143,41,0.12)",
                    "&:hover": {
                      bgcolor: "rgba(245,143,41,0.18)",
                    },
                  },
                  "&:hover": {
                    bgcolor: "rgba(255,255,255,0.04)",
                  },
                }}
              >
                <ListItemIcon
                  sx={{
                    color: "inherit",
                    minWidth: 36,
                  }}
                >
                  {item.icon}
                </ListItemIcon>
                <ListItemText
                  primary={item.label}
                  primaryTypographyProps={{ fontSize: 14 }}
                />
              </ListItemButton>
            </ListItem>
          );
        })}
      </List>

      <Divider sx={{ borderColor: "rgba(255,255,255,0.08)" }} />

      {/* ROLE SWITCHER */}
      <Box sx={{ p: 2 }}>
        <Typography variant="caption" sx={{ color: "rgba(255,255,255,0.6)" }}>
          Quick role switch
        </Typography>
        <Box sx={{ mt: 1, display: "flex", gap: 1 }}>
          <Button
            fullWidth
            size="small"
            variant={role === "Student" ? "contained" : "outlined"}
            onClick={() => setRole("Student")}
            sx={{
              textTransform: "none",
              fontSize: 12,
              bgcolor: role === "Student" ? JAC_ORANGE : "transparent",
              borderColor:
                role === "Student"
                  ? JAC_ORANGE
                  : "rgba(255,255,255,0.3)",
              "&:hover": {
                bgcolor:
                  role === "Student"
                    ? "#ff9b3e"
                    : "rgba(255,255,255,0.08)",
              },
            }}
          >
            Student
          </Button>
          <Button
            fullWidth
            size="small"
            variant={role === "Tutor" ? "contained" : "outlined"}
            onClick={() => setRole("Tutor")}
            sx={{
              textTransform: "none",
              fontSize: 12,
              bgcolor: role === "Tutor" ? JAC_ORANGE : "transparent",
              borderColor:
                role === "Tutor"
                  ? JAC_ORANGE
                  : "rgba(255,255,255,0.3)",
              "&:hover": {
                bgcolor:
                  role === "Tutor"
                    ? "#ff9b3e"
                    : "rgba(255,255,255,0.08)",
              },
            }}
          >
            Tutor
          </Button>
        </Box>
      </Box>
    </Box>
  );

  return (
    <Box
      sx={{
        display: "flex",
        minHeight: "100vh",
        bgcolor: JAC_BG,
      }}
    >
      <CssBaseline />

      {/* TOP APP BAR */}
      <AppBar
        position="fixed"
        sx={{
          zIndex: (t) => t.zIndex.drawer + 1,
          bgcolor: JAC_BG,
          color: "#FFFFFF",
          borderBottom: "1px solid rgba(255,255,255,0.08)",
          boxShadow: "none",
        }}
      >
        <Toolbar>
          {!isSmUp && (
            <IconButton
              color="inherit"
              edge="start"
              onClick={handleDrawerToggle}
              sx={{ mr: 2 }}
            >
              <MenuIcon />
            </IconButton>
          )}
          <Typography variant="h6" sx={{ flexGrow: 1, fontWeight: 600 }}>
            Jac Interactive Tutor
          </Typography>
          <Chip
            label={role}
            size="small"
            sx={{
              mr: 2,
              fontWeight: 600,
              bgcolor: "rgba(255,255,255,0.05)",
              color: "#FFFFFF",
              borderColor: "rgba(255,255,255,0.3)",
            }}
            variant="outlined"
          />
          <Tooltip title="Notifications">
            <IconButton
              color="inherit"
              onClick={() => setNotifOpen(true)}
              sx={{ mr: 1 }}
            >
              <Badge color="warning" variant="dot">
                <NotificationsIcon />
              </Badge>
            </IconButton>
          </Tooltip>
          {/* Simple static avatar – no login/logout */}
          <Avatar
            sx={{
              bgcolor: JAC_ORANGE,
              width: 32,
              height: 32,
              fontWeight: 700,
            }}
          >
            PB
          </Avatar>
        </Toolbar>
      </AppBar>

      {/* DRAWER */}
      {isSmUp ? (
        <Drawer
          variant="permanent"
          sx={{
            width: drawerWidth,
            flexShrink: 0,
            "& .MuiDrawer-paper": {
              width: drawerWidth,
              boxSizing: "border-box",
              bgcolor: JAC_SIDEBAR,
              color: "#FFFFFF",
              borderRight: "1px solid rgba(255,255,255,0.08)",
            },
          }}
        >
          {drawer}
        </Drawer>
      ) : (
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={handleDrawerToggle}
          ModalProps={{ keepMounted: true }}
          sx={{
            "& .MuiDrawer-paper": {
              width: drawerWidth,
              boxSizing: "border-box",
              bgcolor: JAC_SIDEBAR,
              color: "#FFFFFF",
            },
          }}
        >
          {drawer}
        </Drawer>
      )}

      {/* MAIN CONTENT */}
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: 3,
          pt: 10,
          minHeight: "100vh",
          bgcolor: JAC_BG,
        }}
      >
        {children}
      </Box>

      {/* NOTIFICATIONS */}
      <Snackbar
        open={notifOpen}
        autoHideDuration={4000}
        onClose={() => setNotifOpen(false)}
      >
        <Alert
          severity="info"
          onClose={() => setNotifOpen(false)}
          sx={{ width: "100%" }}
        >
          Upcoming session with Tutor Jane at 6:00 PM EAT (demo notification).
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default AppShell;
