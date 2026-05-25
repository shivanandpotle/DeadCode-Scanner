import React from 'react';
import {
  Box, Typography, Accordion, AccordionSummary, AccordionDetails,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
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

const SeverityBadge = ({ severity }) => {
  const cfg = SEVERITY_CONFIG[severity] || SEVERITY_CONFIG.info;
  return (
    <Box
      sx={{
        bgcolor: cfg.bg,
        color: cfg.color,
        fontFamily: '"JetBrains Mono", monospace',
        fontSize: '10px',
        fontWeight: 700,
        px: 1.2,
        py: 0.35,
        borderRadius: '6px',
        letterSpacing: '0.5px',
        textTransform: 'uppercase',
        display: 'inline-block',
        lineHeight: 1.5,
      }}
    >
      {cfg.label}
    </Box>
  );
};

// ---------------------------------------------------------------------------
// CategoryCard
// ---------------------------------------------------------------------------
const CategoryCard = ({ title, score, icon, findings, accentColor = '#a855f7' }) => {
  const scoreColor = getScoreColor(score);
  const issueCount = findings?.length || 0;

  return (
    <Accordion
      disableGutters
      elevation={0}
      sx={{
        mb: 2,
        border: '1px solid #e2e8f0',
        borderLeft: `4px solid ${accentColor}`,
        borderRadius: '12px !important',
        overflow: 'hidden',
        bgcolor: '#ffffff',
        '&:before': { display: 'none' },
        '&.Mui-expanded': { margin: '0 0 16px 0' },
        transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
        '&:hover': {
          borderColor: '#cbd5e1',
          borderLeftColor: accentColor,
          boxShadow: '0 4px 12px rgba(0,0,0,0.04)',
        },
      }}
    >
      {/* ── Summary row ────────────────────────────────────────────── */}
      <AccordionSummary
        expandIcon={<ExpandMoreIcon sx={{ color: '#64748b' }} />}
        sx={{
          px: 3,
          py: 0.5,
          '& .MuiAccordionSummary-content': {
            my: 1.5,
            alignItems: 'center',
            gap: 0,
          },
        }}
      >
        {/* Icon chip */}
        <Box
          sx={{
            width: 42,
            height: 42,
            borderRadius: '10px',
            bgcolor: alpha(accentColor, 0.08),
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: accentColor,
            mr: 2,
            flexShrink: 0,
          }}
        >
          {icon}
        </Box>

        {/* Title + progress */}
        <Box sx={{ flexGrow: 1, mr: 2, minWidth: 0 }}>
          <Typography
            sx={{
              fontWeight: 700,
              color: '#0f172a',
              fontFamily: '"Space Grotesk", sans-serif',
              fontSize: '16px',
              lineHeight: 1.3,
            }}
          >
            {title}
          </Typography>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mt: 1 }}>
            <Box
              sx={{
                flexGrow: 1,
                height: 6,
                bgcolor: '#f1f5f9',
                borderRadius: '3px',
                overflow: 'hidden',
              }}
            >
              <Box
                sx={{
                  width: `${score}%`,
                  height: '100%',
                  bgcolor: scoreColor,
                  borderRadius: '3px',
                  transition: 'width 1s ease-out',
                }}
              />
            </Box>
            <Typography
              sx={{
                fontWeight: 700,
                fontFamily: '"JetBrains Mono", monospace',
                fontSize: '13px',
                color: scoreColor,
                flexShrink: 0,
                minWidth: 50,
                textAlign: 'right',
              }}
            >
              {score}/100
            </Typography>
          </Box>
        </Box>

        {/* Issue count badge */}
        <Box
          sx={{
            bgcolor: issueCount > 0 ? '#f8fafc' : '#f0fdf4',
            border: `1px solid ${issueCount > 0 ? '#e2e8f0' : '#bbf7d0'}`,
            borderRadius: '8px',
            px: 1.5,
            py: 0.5,
            mr: 1,
            flexShrink: 0,
          }}
        >
          <Typography
            sx={{
              fontFamily: '"JetBrains Mono", monospace',
              fontSize: '12px',
              fontWeight: 600,
              color: issueCount > 0 ? '#64748b' : '#10b981',
            }}
          >
            {issueCount} {issueCount === 1 ? 'issue' : 'issues'}
          </Typography>
        </Box>
      </AccordionSummary>

      {/* ── Expanded findings ──────────────────────────────────────── */}
      <AccordionDetails sx={{ px: 3, pt: 0, pb: 3 }}>
        <Box sx={{ borderTop: '1px solid #f1f5f9', pt: 2.5 }}>
          {findings && findings.length > 0 ? (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
              {findings.map((finding, idx) => (
                <Box
                  key={idx}
                  sx={{
                    p: 2,
                    borderRadius: '10px',
                    bgcolor: '#fafbfc',
                    border: '1px solid #f1f5f9',
                    transition: 'all 0.2s ease',
                    '&:hover': { bgcolor: '#f8fafc', borderColor: '#e2e8f0' },
                  }}
                >
                  {/* Type + severity */}
                  <Box
                    sx={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      mb: 1,
                    }}
                  >
                    <Typography
                      sx={{
                        fontFamily: '"JetBrains Mono", monospace',
                        fontWeight: 700,
                        color: '#475569',
                        textTransform: 'uppercase',
                        fontSize: '11px',
                        letterSpacing: '0.3px',
                      }}
                    >
                      {finding.type.replace(/_/g, ' ')}
                    </Typography>
                    <SeverityBadge severity={finding.severity} />
                  </Box>

                  {/* Message */}
                  <Typography
                    sx={{
                      color: '#334155',
                      fontFamily: '"Space Grotesk", sans-serif',
                      fontSize: '14px',
                      lineHeight: 1.6,
                      mb: finding.file ? 1.5 : 0,
                    }}
                  >
                    {finding.message}
                  </Typography>

                  {/* File chip */}
                  {finding.file && (
                    <Typography
                      component="span"
                      sx={{
                        fontFamily: '"JetBrains Mono", monospace',
                        color: '#a855f7',
                        bgcolor: '#ffffff',
                        border: '1px solid #e2e8f0',
                        px: 1.5,
                        py: 0.4,
                        borderRadius: '6px',
                        display: 'inline-block',
                        fontSize: '11px',
                      }}
                    >
                      {finding.file}
                      {finding.line ? `:${finding.line}` : ''}
                    </Typography>
                  )}
                </Box>
              ))}
            </Box>
          ) : (
            <Box sx={{ textAlign: 'center', py: 3 }}>
              <Typography
                sx={{
                  color: '#10b981',
                  fontFamily: '"JetBrains Mono", monospace',
                  fontSize: '13px',
                  fontWeight: 600,
                }}
              >
                ✨ No issues found — clean as a whistle!
              </Typography>
            </Box>
          )}
        </Box>
      </AccordionDetails>
    </Accordion>
  );
};

export default CategoryCard;
