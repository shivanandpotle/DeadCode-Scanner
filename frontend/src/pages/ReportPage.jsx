import React, { useEffect, useState, useMemo } from 'react';
import {
  Container, Typography, Box, Grid, CircularProgress, Button,
  Tabs, Tab, Fade, Paper,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import Navbar from '../components/Navbar';
import CategoryCard from '../components/CategoryCard';
import { useParams } from 'react-router-dom';
import { reportAPI } from '../services/api';
import SecurityIcon from '@mui/icons-material/Security';
import DeleteSweepIcon from '@mui/icons-material/DeleteSweep';
import ArchitectureIcon from '@mui/icons-material/Architecture';
import BuildCircleIcon from '@mui/icons-material/BuildCircle';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import BugReportIcon from '@mui/icons-material/BugReport';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import ErrorIcon from '@mui/icons-material/Error';
import FolderOpenIcon from '@mui/icons-material/FolderOpen';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp';

// =============================================================================
// MOCK DATA — used automatically when the backend is offline (dev / demo)
// =============================================================================
const MOCK_REPORT = {
  repo_owner: 'SarthakDhatrak',
  repo_name: 'DeadCode-Scanner',
  overall_score: 62,
  letter_grade: 'C+',
  security_score: 45,
  dead_code_score: 70,
  architecture_score: 78,
  tech_debt_score: 55,
  ai_verdict:
    'This codebase is a mixed bag. While the architecture shows some thoughtful decisions ' +
    'with clean separation of concerns, the security posture needs serious attention. Several ' +
    'hardcoded secrets and unvalidated inputs were found scattered across the backend. Dead code ' +
    'is moderate — a few orphaned imports and commented-out blocks linger like ghosts in the ' +
    'machine. Tech debt is accumulating with some God-methods exceeding 200 lines. Overall: it ' +
    'works, but it\'s held together with duct tape and good intentions. Refactor the security ' +
    'layer urgently, prune the dead code, and break apart those monolithic functions before they ' +
    'become truly unmanageable.',
  findings: {
    security: [
      { type: 'hardcoded_secret', severity: 'critical', message: 'API key found hardcoded in config.py — use environment variables instead.', file: 'backend/config.py', line: 12 },
      { type: 'sql_injection', severity: 'critical', message: 'Raw SQL query with string interpolation detected. Use parameterized queries.', file: 'backend/routes/scan.py', line: 87 },
      { type: 'exec_injection', severity: 'warning', message: 'Usage of exec() found — potential code injection vector.', file: 'backend/utils/analyzer.py', line: 134 },
      { type: 'wildcard_import', severity: 'info', message: 'Wildcard import detected (from module import *). Use explicit imports for clarity.', file: 'backend/utils/__init__.py', line: 1 },
    ],
    dead_code: [
      { type: 'unused_variable', severity: 'warning', message: 'Variable `temp_result` is assigned but never used anywhere in scope.', file: 'backend/routes/scan.py', line: 45 },
      { type: 'commented_code', severity: 'info', message: 'Block of 23 commented-out lines detected. Remove or document the reason.', file: 'frontend/src/pages/DashboardPage.jsx', line: 112 },
      { type: 'orphan_import', severity: 'info', message: 'Module `datetime` is imported but never referenced in this file.', file: 'backend/app.py', line: 3 },
    ],
    architecture: [
      { type: 'circular_dependency', severity: 'warning', message: 'Circular import detected between routes/scan.py and utils/analyzer.py.', file: 'backend/routes/scan.py', line: 5 },
      { type: 'deep_nesting', severity: 'info', message: 'Callback nesting depth of 5 detected. Consider refactoring for readability.', file: 'frontend/src/pages/ScanningPage.jsx', line: 78 },
    ],
    tech_debt: [
      { type: 'god_method', severity: 'warning', message: 'Function `analyze_repository` exceeds 200 lines. Break into smaller, testable functions.', file: 'backend/utils/analyzer.py', line: 15 },
      { type: 'debug_console', severity: 'info', message: 'console.log() statement left in production code. Remove before shipping.', file: 'frontend/src/services/api.js', line: 8 },
      { type: 'missing_error_handling', severity: 'warning', message: 'API call has no try/catch boundary — unhandled rejections will crash.', file: 'frontend/src/pages/DashboardPage.jsx', line: 34 },
      { type: 'high_complexity', severity: 'info', message: 'Cyclomatic complexity of 15 detected. Consider simplifying control flow.', file: 'backend/utils/analyzer.py', line: 89 },
    ],
  },
};

// =============================================================================
// HELPER UTILITIES
// =============================================================================
const getScoreColor = (s) => {
  if (s >= 71) return '#10b981';
  if (s >= 41) return '#f59e0b';
  return '#ef4444';
};

const SEVERITY_CONFIG = {
  critical: { bg: '#fee2e2', color: '#b91c1c', label: 'CRITICAL' },
  warning:  { bg: '#fef3c7', color: '#b45309', label: 'WARNING' },
  info:     { bg: '#f1f5f9', color: '#64748b', label: 'INFO' },
};

const CATEGORIES = [
  { key: 'security',     title: 'Security & Vulnerabilities',       icon: <SecurityIcon />,     accent: '#ef4444', scoreKey: 'security_score' },
  { key: 'dead_code',    title: 'Dead Code & Redundancy',           icon: <DeleteSweepIcon />,  accent: '#f59e0b', scoreKey: 'dead_code_score' },
  { key: 'architecture', title: 'Architecture & Structural Flow',   icon: <ArchitectureIcon />, accent: '#a855f7', scoreKey: 'architecture_score' },
  { key: 'tech_debt',    title: 'Tech Debt & Design Quality',       icon: <BuildCircleIcon />,  accent: '#10b981', scoreKey: 'tech_debt_score' },
];

const TAB_FILTERS = [
  { label: 'All',          key: 'all' },
  { label: 'Security',     key: 'security' },
  { label: 'Dead Code',    key: 'dead_code' },
  { label: 'Architecture', key: 'architecture' },
  { label: 'Tech Debt',    key: 'tech_debt' },
];

// =============================================================================
// SUB-COMPONENTS
// =============================================================================

/* ── Animated SVG Score Ring ─────────────────────────────────────────────── */
const ScoreRing = ({ score, grade, size = 160 }) => {
  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const targetOffset = circumference - (score / 100) * circumference;
  const scoreColor = getScoreColor(score);

  const [dashOffset, setDashOffset] = useState(circumference);

  useEffect(() => {
    const t = setTimeout(() => setDashOffset(targetOffset), 80);
    return () => clearTimeout(t);
  }, [targetOffset]);

  return (
    <Box sx={{ position: 'relative', width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle
          cx={size / 2} cy={size / 2} r={radius}
          fill="none" stroke="#f1f5f9" strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2} cy={size / 2} r={radius}
          fill="none" stroke={scoreColor} strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{
            transition: 'stroke-dashoffset 1.5s cubic-bezier(0.4, 0, 0.2, 1)',
            filter: `drop-shadow(0 0 6px ${alpha(scoreColor, 0.35)})`,
          }}
        />
      </svg>
      <Box
        sx={{
          position: 'absolute', inset: 0,
          display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center',
        }}
      >
        <Typography
          sx={{
            fontSize: '40px', fontWeight: 800, lineHeight: 1,
            fontFamily: '"JetBrains Mono", monospace',
            color: scoreColor,
          }}
        >
          {score}
        </Typography>
        <Typography
          sx={{
            fontSize: '16px', fontWeight: 700, mt: 0.5,
            fontFamily: '"Space Grotesk", sans-serif',
            color: scoreColor,
          }}
        >
          {grade}
        </Typography>
      </Box>
    </Box>
  );
};

/* ── Quick Stat Card ─────────────────────────────────────────────────── */
const StatCard = ({ icon, label, value, color }) => (
  <Paper
    elevation={0}
    sx={{
      p: 2.5,
      border: '1px solid #e2e8f0',
      borderRadius: '12px',
      display: 'flex',
      alignItems: 'center',
      gap: 2,
      bgcolor: '#ffffff',
      transition: 'all 0.25s ease',
      '&:hover': {
        borderColor: '#cbd5e1',
        transform: 'translateY(-2px)',
        boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
      },
    }}
  >
    <Box
      sx={{
        width: 44, height: 44, borderRadius: '10px',
        bgcolor: alpha(color, 0.08),
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        color,
      }}
    >
      {icon}
    </Box>
    <Box>
      <Typography
        sx={{
          fontSize: '24px', fontWeight: 800, lineHeight: 1.2,
          fontFamily: '"JetBrains Mono", monospace',
          color: '#0f172a',
        }}
      >
        {value}
      </Typography>
      <Typography
        sx={{
          fontSize: '11px', fontWeight: 600,
          fontFamily: '"JetBrains Mono", monospace',
          color: '#64748b',
          textTransform: 'uppercase',
          letterSpacing: '0.5px',
        }}
      >
        {label}
      </Typography>
    </Box>
  </Paper>
);

/* ── Severity Badge (inline) ─────────────────────────────────────────── */
const SeverityBadge = ({ severity }) => {
  const cfg = SEVERITY_CONFIG[severity] || SEVERITY_CONFIG.info;
  return (
    <Box
      sx={{
        bgcolor: cfg.bg, color: cfg.color,
        fontFamily: '"JetBrains Mono", monospace',
        fontSize: '10px', fontWeight: 700,
        px: 1.2, py: 0.35, borderRadius: '6px',
        letterSpacing: '0.5px', textTransform: 'uppercase',
        display: 'inline-block', lineHeight: 1.5,
      }}
    >
      {cfg.label}
    </Box>
  );
};

/* ── Category icon for findings ──────────────────────────────────────── */
const getCategoryIcon = (cat) => {
  switch (cat) {
    case 'security':     return '🔒';
    case 'dead_code':    return '🗑️';
    case 'architecture': return '🏗️';
    case 'tech_debt':    return '🛠️';
    default:             return '📄';
  }
};

// =============================================================================
// MAIN REPORT PAGE
// =============================================================================
const ReportPage = () => {
  const { owner, repo } = useParams();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState(0);
  const [showAll, setShowAll] = useState(false);

  // ── Fetch report (falls back to mock data when backend is offline) ──
  useEffect(() => {
    const fetchReport = async () => {
      try {
        const data = await reportAPI.getPublicReport(owner, repo);
        setReport(data);
      } catch (error) {
        console.error('Failed to fetch report — loading demo data', error);
        setReport(MOCK_REPORT);
      } finally {
        setLoading(false);
      }
    };
    fetchReport();
  }, [owner, repo]);

  // ── Derived data ──────────────────────────────────────────────────────
  const allFindings = useMemo(() => {
    if (!report?.findings) return [];
    const flat = [];
    Object.entries(report.findings).forEach(([category, list]) => {
      if (Array.isArray(list)) {
        list.forEach((item) => flat.push({ ...item, category }));
      }
    });
    const weights = { critical: 3, warning: 2, info: 1 };
    flat.sort((a, b) => (weights[b.severity] || 0) - (weights[a.severity] || 0));
    return flat;
  }, [report]);

  const filteredFindings = useMemo(() => {
    const key = TAB_FILTERS[activeTab]?.key;
    if (!key || key === 'all') return allFindings;
    return allFindings.filter((f) => f.category === key);
  }, [allFindings, activeTab]);

  const displayFindings = showAll ? filteredFindings : filteredFindings.slice(0, 10);

  const stats = useMemo(() => {
    const critical = allFindings.filter((f) => f.severity === 'critical').length;
    const warnings = allFindings.filter((f) => f.severity === 'warning').length;
    const files = new Set(allFindings.map((f) => f.file).filter(Boolean)).size;
    return { total: allFindings.length, critical, warnings, files };
  }, [allFindings]);

  // ── Share ─────────────────────────────────────────────────────────────
  const shareText = report
    ? `My GitHub repo (${report.repo_name}) just got roasted by AI 🔥 Score: ${report.overall_score}/100 Grade: ${report.letter_grade}. Can your code survive the scan?`
    : '';

  const handleTwitterShare = () => {
    window.open(
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(window.location.href)}`,
      '_blank',
    );
  };

  // ── Loading state ─────────────────────────────────────────────────────
  if (loading) {
    return (
      <Box sx={{ minHeight: '100vh', bgcolor: '#f8fafc' }}>
        <Navbar />
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', mt: 20, gap: 2 }}>
          <CircularProgress sx={{ color: '#a855f7' }} />
          <Typography sx={{ color: '#64748b', fontFamily: '"JetBrains Mono", monospace', fontSize: '13px' }}>
            Loading report…
          </Typography>
        </Box>
      </Box>
    );
  }

  // ── Error state ───────────────────────────────────────────────────────
  if (!report) {
    return (
      <Box sx={{ minHeight: '100vh', bgcolor: '#f8fafc' }}>
        <Navbar />
        <Container sx={{ mt: 10, textAlign: 'center' }}>
          <Typography variant="h2" sx={{ color: '#ef4444', fontFamily: '"Space Grotesk", sans-serif', fontWeight: 800 }}>
            Report Not Found
          </Typography>
          <Typography sx={{ mt: 2, color: '#64748b', fontFamily: '"Space Grotesk", sans-serif' }}>
            This repository scan may have failed or does not exist.
          </Typography>
        </Container>
      </Box>
    );
  }

  const scoreColor = getScoreColor(report.overall_score);

  // =====================================================================
  // RENDER
  // =====================================================================
  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#f8fafc', display: 'flex', flexDirection: 'column' }}>
      <Navbar />

      <Container maxWidth="lg" sx={{ mt: 4, mb: 10, flexGrow: 1 }}>
        {/* ── Back button ────────────────────────────────────────────── */}
        <Button
          startIcon={<ArrowBackIcon sx={{ fontSize: '16px !important' }} />}
          onClick={() => window.history.back()}
          sx={{
            color: '#64748b',
            fontFamily: '"JetBrains Mono", monospace',
            fontSize: '13px',
            textTransform: 'none',
            mb: 3,
            px: 0,
            '&:hover': { color: '#a855f7', bgcolor: 'transparent' },
          }}
        >
          BACK_TO_CONSOLE
        </Button>

        <Fade in timeout={600}>
          <Box>
            {/* ============================================================
                SECTION 1 — Report Header
            ============================================================ */}
            <Paper
              elevation={0}
              sx={{
                p: { xs: 3, md: 5 },
                mb: 4,
                border: '1px solid #e2e8f0',
                borderRadius: '16px',
                bgcolor: '#ffffff',
                display: 'flex',
                flexDirection: { xs: 'column', md: 'row' },
                alignItems: { xs: 'center', md: 'flex-start' },
                gap: { xs: 4, md: 6 },
              }}
            >
              {/* Left: repo info */}
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography
                  sx={{
                    fontFamily: '"JetBrains Mono", monospace',
                    fontSize: '11px',
                    fontWeight: 700,
                    color: '#a855f7',
                    textTransform: 'uppercase',
                    letterSpacing: '2px',
                    mb: 1.5,
                  }}
                >
                  Code Health Report
                </Typography>

                <Typography
                  variant="h1"
                  sx={{
                    fontFamily: '"Space Grotesk", sans-serif',
                    fontWeight: 800,
                    fontSize: { xs: '28px', md: '36px' },
                    color: '#0f172a',
                    lineHeight: 1.15,
                    letterSpacing: '-0.5px',
                    mb: 2,
                    wordBreak: 'break-word',
                  }}
                >
                  {report.repo_owner}{' '}
                  <Typography
                    component="span"
                    sx={{
                      fontWeight: 800,
                      fontSize: 'inherit',
                      fontFamily: 'inherit',
                      color: '#64748b',
                    }}
                  >
                    /
                  </Typography>{' '}
                  {report.repo_name}
                </Typography>

                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap', mb: 3 }}>
                  <Box
                    sx={{
                      bgcolor: '#f1f5f9',
                      px: 1.5,
                      py: 0.4,
                      borderRadius: '6px',
                      fontFamily: '"JetBrains Mono", monospace',
                      fontSize: '11px',
                      fontWeight: 600,
                      color: '#64748b',
                    }}
                  >
                    branch: main
                  </Box>
                  <Box
                    sx={{
                      bgcolor: alpha(scoreColor, 0.08),
                      color: scoreColor,
                      px: 1.5,
                      py: 0.4,
                      borderRadius: '6px',
                      fontFamily: '"JetBrains Mono", monospace',
                      fontSize: '11px',
                      fontWeight: 700,
                    }}
                  >
                    {report.overall_score >= 71 ? 'HEALTHY' : report.overall_score >= 41 ? 'NEEDS WORK' : 'AT RISK'}
                  </Box>
                </Box>

                <Button
                  variant="contained"
                  onClick={handleTwitterShare}
                  sx={{
                    fontFamily: '"JetBrains Mono", monospace',
                    fontSize: '13px',
                    fontWeight: 700,
                    bgcolor: '#0f172a',
                    color: '#ffffff',
                    px: 3,
                    py: 1.2,
                    borderRadius: '10px',
                    textTransform: 'none',
                    boxShadow: 'none',
                    '&:hover': { bgcolor: '#1e293b', boxShadow: 'none' },
                  }}
                >
                  Share Report →
                </Button>
              </Box>

              {/* Right: score ring */}
              <Box
                sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  flexShrink: 0,
                }}
              >
                <ScoreRing score={report.overall_score} grade={report.letter_grade} size={160} />
                <Typography
                  sx={{
                    mt: 1.5,
                    fontFamily: '"JetBrains Mono", monospace',
                    fontSize: '11px',
                    fontWeight: 700,
                    color: '#94a3b8',
                    textTransform: 'uppercase',
                    letterSpacing: '2px',
                  }}
                >
                  Overall Score
                </Typography>
              </Box>
            </Paper>

            {/* ============================================================
                SECTION 2 — Quick Stats
            ============================================================ */}
            <Grid container spacing={2.5} sx={{ mb: 5 }}>
              <Grid size={{ xs: 6, md: 3 }}>
                <StatCard
                  icon={<BugReportIcon fontSize="small" />}
                  label="Total Issues"
                  value={stats.total}
                  color="#64748b"
                />
              </Grid>
              <Grid size={{ xs: 6, md: 3 }}>
                <StatCard
                  icon={<ErrorIcon fontSize="small" />}
                  label="Critical"
                  value={stats.critical}
                  color="#ef4444"
                />
              </Grid>
              <Grid size={{ xs: 6, md: 3 }}>
                <StatCard
                  icon={<WarningAmberIcon fontSize="small" />}
                  label="Warnings"
                  value={stats.warnings}
                  color="#f59e0b"
                />
              </Grid>
              <Grid size={{ xs: 6, md: 3 }}>
                <StatCard
                  icon={<FolderOpenIcon fontSize="small" />}
                  label="Files Affected"
                  value={stats.files}
                  color="#a855f7"
                />
              </Grid>
            </Grid>

            {/* ============================================================
                SECTION 3 — Category Breakdown
            ============================================================ */}
            <Box sx={{ mb: 5 }}>
              <Typography
                variant="h3"
                sx={{
                  mb: 3,
                  fontWeight: 800,
                  letterSpacing: '-0.5px',
                  fontFamily: '"Space Grotesk", sans-serif',
                  color: '#0f172a',
                }}
              >
                Category Breakdown
              </Typography>

              {CATEGORIES.map((cat) => (
                <CategoryCard
                  key={cat.key}
                  title={cat.title}
                  score={report[cat.scoreKey]}
                  icon={cat.icon}
                  findings={report.findings?.[cat.key]}
                  accentColor={cat.accent}
                />
              ))}
            </Box>

            {/* ============================================================
                SECTION 4 — AI Verdict
            ============================================================ */}
            {(report.ai_verdict || report.ai_summary) && (
              <Paper
                elevation={0}
                sx={{
                  mb: 5,
                  p: { xs: 3, md: 5 },
                  border: '1px solid #e2e8f0',
                  borderLeft: '4px solid #a855f7',
                  borderRadius: '12px',
                  bgcolor: '#ffffff',
                  position: 'relative',
                  overflow: 'hidden',
                }}
              >
                {/* Subtle purple glow in corner */}
                <Box
                  sx={{
                    position: 'absolute',
                    top: -40,
                    right: -40,
                    width: 120,
                    height: 120,
                    borderRadius: '50%',
                    background: `radial-gradient(circle, ${alpha('#a855f7', 0.06)} 0%, transparent 70%)`,
                    pointerEvents: 'none',
                  }}
                />

                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 3 }}>
                  <AutoAwesomeIcon sx={{ color: '#a855f7', fontSize: '20px' }} />
                  <Typography
                    sx={{
                      fontFamily: '"JetBrains Mono", monospace',
                      fontSize: '11px',
                      fontWeight: 700,
                      color: '#a855f7',
                      letterSpacing: '3px',
                      textTransform: 'uppercase',
                    }}
                  >
                    AI Verdict
                  </Typography>
                </Box>

                <Typography
                  sx={{
                    fontFamily: '"Space Grotesk", sans-serif',
                    color: '#0f172a',
                    fontSize: '15px',
                    lineHeight: 1.8,
                    fontWeight: 400,
                  }}
                >
                  {report.ai_verdict || report.ai_summary}
                </Typography>

                <Typography
                  sx={{
                    mt: 4,
                    fontFamily: '"JetBrains Mono", monospace',
                    fontSize: '11px',
                    color: '#94a3b8',
                  }}
                >
                  Powered by Gemini AI
                </Typography>
              </Paper>
            )}

            {/* ============================================================
                SECTION 5 — Detailed Findings (Tabbed)
            ============================================================ */}
            <Box>
              <Typography
                variant="h3"
                sx={{
                  mb: 3,
                  fontWeight: 800,
                  letterSpacing: '-0.5px',
                  fontFamily: '"Space Grotesk", sans-serif',
                  color: '#0f172a',
                }}
              >
                All Findings ({allFindings.length})
              </Typography>

              {/* Tab bar */}
              <Box
                sx={{
                  borderBottom: '1px solid #e2e8f0',
                  mb: 3,
                }}
              >
                <Tabs
                  value={activeTab}
                  onChange={(_, v) => { setActiveTab(v); setShowAll(false); }}
                  variant="scrollable"
                  scrollButtons="auto"
                  slotProps={{ indicator: { sx: { bgcolor: '#a855f7', height: '3px', borderRadius: '3px 3px 0 0' } } }}
                  sx={{
                    minHeight: 44,
                    '& .MuiTab-root': {
                      fontFamily: '"JetBrains Mono", monospace',
                      fontSize: '12px',
                      fontWeight: 600,
                      textTransform: 'none',
                      color: '#64748b',
                      minHeight: 44,
                      px: 2,
                      '&.Mui-selected': { color: '#a855f7' },
                    },
                  }}
                >
                  {TAB_FILTERS.map((tf) => {
                    const count =
                      tf.key === 'all'
                        ? allFindings.length
                        : allFindings.filter((f) => f.category === tf.key).length;
                    return <Tab key={tf.key} label={`${tf.label} (${count})`} />;
                  })}
                </Tabs>
              </Box>

              {/* Findings list */}
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                {displayFindings.length === 0 && (
                  <Box
                    sx={{
                      textAlign: 'center',
                      py: 6,
                      bgcolor: '#ffffff',
                      border: '1px solid #e2e8f0',
                      borderRadius: '12px',
                    }}
                  >
                    <Typography
                      sx={{
                        color: '#10b981',
                        fontFamily: '"JetBrains Mono", monospace',
                        fontSize: '14px',
                        fontWeight: 600,
                      }}
                    >
                      ✨ No issues in this category — nice work!
                    </Typography>
                  </Box>
                )}

                {displayFindings.map((item, idx) => (
                  <Paper
                    key={idx}
                    elevation={0}
                    sx={{
                      p: 2.5,
                      border: '1px solid #e2e8f0',
                      borderRadius: '10px',
                      bgcolor: '#ffffff',
                      display: 'flex',
                      flexDirection: { xs: 'column', sm: 'row' },
                      alignItems: { xs: 'flex-start', sm: 'center' },
                      gap: { xs: 1.5, sm: 2.5 },
                      transition: 'all 0.2s ease',
                      '&:hover': {
                        borderColor: '#cbd5e1',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                      },
                    }}
                  >
                    {/* Category icon + severity */}
                    <Box
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 1.5,
                        flexShrink: 0,
                        minWidth: { sm: '130px' },
                      }}
                    >
                      <Typography sx={{ fontSize: '18px', lineHeight: 1 }}>
                        {getCategoryIcon(item.category)}
                      </Typography>
                      <SeverityBadge severity={item.severity} />
                    </Box>

                    {/* Type + message */}
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography
                        sx={{
                          fontFamily: '"Space Grotesk", sans-serif',
                          fontWeight: 700,
                          fontSize: '14px',
                          color: '#0f172a',
                          lineHeight: 1.3,
                          mb: 0.3,
                        }}
                      >
                        {item.type.replace(/_/g, ' ').toUpperCase()}
                      </Typography>
                      <Typography
                        sx={{
                          fontFamily: '"Space Grotesk", sans-serif',
                          fontSize: '13px',
                          color: '#64748b',
                          lineHeight: 1.5,
                        }}
                      >
                        {item.message}
                      </Typography>
                    </Box>

                    {/* File chip */}
                    {item.file && (
                      <Typography
                        component="span"
                        sx={{
                          fontFamily: '"JetBrains Mono", monospace',
                          color: '#a855f7',
                          bgcolor: '#f8fafc',
                          border: '1px solid #e2e8f0',
                          px: 1.5,
                          py: 0.4,
                          borderRadius: '6px',
                          fontSize: '11px',
                          flexShrink: 0,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {item.file.split('/').pop()}
                        {item.line ? `:${item.line}` : ''}
                      </Typography>
                    )}
                  </Paper>
                ))}
              </Box>

              {/* Show all / Show less toggle */}
              {filteredFindings.length > 10 && (
                <Box sx={{ textAlign: 'center', mt: 3 }}>
                  <Button
                    onClick={() => setShowAll((prev) => !prev)}
                    endIcon={
                      showAll
                        ? <KeyboardArrowUpIcon sx={{ fontSize: '18px !important' }} />
                        : <KeyboardArrowDownIcon sx={{ fontSize: '18px !important' }} />
                    }
                    sx={{
                      fontFamily: '"JetBrains Mono", monospace',
                      fontSize: '12px',
                      fontWeight: 600,
                      color: '#64748b',
                      textTransform: 'none',
                      '&:hover': { color: '#a855f7', bgcolor: 'transparent' },
                    }}
                  >
                    {showAll
                      ? 'Show less'
                      : `Show all ${filteredFindings.length} findings`}
                  </Button>
                </Box>
              )}
            </Box>
          </Box>
        </Fade>
      </Container>
    </Box>
  );
};

export default ReportPage;
