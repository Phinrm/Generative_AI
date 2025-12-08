// src/pages/SubjectsPage.tsx
import React, { useEffect, useState } from "react";
import {
  Box,
  Typography,
  Grid,
  Card,
  CardHeader,
  CardContent,
  Alert,
  CircularProgress,
  Paper,
  Button,
  Dialog,
  DialogContent,
  AppBar,
  Toolbar,
  IconButton,
  Snackbar,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";

import {
  listLessons,
  getLessonDetail,
  recordAttempt,
  syncLessonsFromGithub,
  type LessonSummary,
  type LessonDetail,
} from "../api";
import CodeBlockEditor from "../components/CodeBlockEditor";
import { DEMO_USER_ID } from "../constants";

// =======================================================
// TEXT NORMALIZATION & PARSING
// =======================================================

// Normalize raw lesson content – fix <div class="code-block">,
// remove stray HTML and normalize line breaks.
function normalizeLessonText(content: string): string {
  let text = content;

  // Convert <div class="code-block">...</div> into fenced blocks
  text = text.replace(
    /<div\s+class=["']code-block["']\s*>([\s\S]*?)<\/div>/gi,
    (match, inner) => {
      const cleanedInner = String(inner)
        .replace(/<br\s*\/?>/gi, "\n")
        .replace(/\r\n/g, "\n")
        .trim();

      // If there are already ``` fences inside, just unwrap
      if (cleanedInner.includes("```")) {
        return "\n" + cleanedInner + "\n";
      }

      return `\n\`\`\`jac\n${cleanedInner}\n\`\`\`\n`;
    }
  );

  // Turn leftover <br> into real newlines
  text = text.replace(/<br\s*\/?>/gi, "\n");

  // Remove any other <div> tags
  text = text.replace(/<\/?div[^>]*>/gi, "");

  // Normalize line endings and NBSP
  text = text
    .replace(/\r\n/g, "\n")
    .replace(/\u00a0/g, " ")
    .split("\n")
    .map((l) => l.replace(/\s+$/g, ""))
    .join("\n");

  return text;
}

// Split content into TEXT vs CODE blocks using ``` fences
function parseLessonContent(
  content: string
): { type: "text" | "code"; value: string; language?: string }[] {
  const blocks: { type: "text" | "code"; value: string; language?: string }[] =
    [];
  const fenceRegex = /```(\w+)?\n([\s\S]*?)```/g;

  const normalized = normalizeLessonText(content);
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = fenceRegex.exec(normalized)) !== null) {
    const [full, lang, codeBody] = match;
    const start = match.index;

    // Text before this code block
    if (start > lastIndex) {
      const textChunk = normalized.slice(lastIndex, start).trim();
      if (textChunk) {
        blocks.push({ type: "text", value: textChunk });
      }
    }

    blocks.push({
      type: "code",
      value: codeBody.trimEnd(),
      language: lang || "code",
    });

    lastIndex = start + full.length;
  }

  // Any remaining text after the last code block
  if (lastIndex < normalized.length) {
    const remaining = normalized.slice(lastIndex).trim();
    if (remaining) {
      blocks.push({ type: "text", value: remaining });
    }
  }

  if (blocks.length === 0 && normalized.trim()) {
    blocks.push({ type: "text", value: normalized.trim() });
  }

  return blocks;
}

// Inline markdown → simple HTML (bold, italic, code) and cleanup
function formatInlineToHtml(raw: string): string {
  // normalize spaces and strip stray <br>
  let text = raw.replace(/<br\s*\/?>/gi, " ");

  // escape HTML
  let html = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  // bold **text**
  html = html.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");

  // italics *text* or _text_
  html = html.replace(/(\s|^)\*(.+?)\*(\s|$)/g, "$1<em>$2</em>$3");
  html = html.replace(/(\s|^)\_(.+?)\_(\s|$)/g, "$1<em>$2</em>$3");

  // inline code `code`
  html = html.replace(/`([^`]+)`/g, "<code>$1</code>");

  // double hyphens → en dash
  html = html.replace(/--+/g, "–");

  // strip any leftover markdown markers
  html = html.replace(/\*\*/g, "");
  html = html.replace(/`+/g, "");
  html = html.replace(/^#+\s*/gm, "");

  return html;
}

// Render a text block with paragraphs, headings, lists, tables, and clean section markers
function renderTextBlock(text: string, blockIndex: number) {
  const lines = text.split(/\r?\n/);
  const elements: React.ReactNode[] = [];
  let i = 0;

  const flushParagraph = (buffer: string[]) => {
    if (!buffer.length) return;
    const joined = buffer.join(" ").trim();
    if (!joined) return;
    elements.push(
      <Typography
        key={`p_${blockIndex}_${elements.length}`}
        paragraph
        sx={{ fontSize: 15, lineHeight: 1.7 }}
        dangerouslySetInnerHTML={{ __html: formatInlineToHtml(joined) }}
      />
    );
    buffer.length = 0;
  };

  let paragraphBuffer: string[] = [];

  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim()) {
      flushParagraph(paragraphBuffer);
      i++;
      continue;
    }

    // horizontal rules like --- or ***
    if (/^\s*(-{3,}|\*{3,})\s*$/.test(line)) {
      flushParagraph(paragraphBuffer);
      i++;
      continue;
    }

    // Section markers like === "Jac", === "Jac Configuration"
    const sectionMatch = line.match(/^\s*={3,}\s*"?(.+?)"?\s*={0,}\s*$/);
    if (sectionMatch) {
      flushParagraph(paragraphBuffer);
      const sectionTitle = sectionMatch[1].trim();

      if (sectionTitle) {
        elements.push(
          <Typography
            key={`sec_${blockIndex}_${elements.length}`}
            variant="h5"
            sx={{ mt: 3, mb: 1.5, fontWeight: 700 }}
          >
            {sectionTitle}
          </Typography>
        );
      }

      i++;
      continue;
    }

    // Headings: #, ##, ###
    const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      flushParagraph(paragraphBuffer);
      const level = headingMatch[1].length;
      const text = headingMatch[2].trim();
      const variant =
        level === 1 ? "h4" : level === 2 ? "h5" : "h6";

      elements.push(
        <Typography
          key={`h_${blockIndex}_${elements.length}`}
          variant={variant as any}
          sx={{ mt: 2, mb: 1, fontWeight: 700 }}
          dangerouslySetInnerHTML={{ __html: formatInlineToHtml(text) }}
        />
      );
      i++;
      continue;
    }

    // Tables: lines starting with |
    if (/^\s*\|.*\|\s*$/.test(line)) {
      flushParagraph(paragraphBuffer);
      const tableLines: string[] = [];
      while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) {
        tableLines.push(lines[i]);
        i++;
      }
      if (tableLines.length) {
        const rows = tableLines.map((ln) =>
          ln
            .trim()
            .replace(/^\|/, "")
            .replace(/\|$/, "")
            .split("|")
            .map((c) => c.trim())
        );

        // drop separator row (---)
        const filteredRows = rows.filter(
          (r) => !r.every((cell) => /^-+$/.test(cell))
        );

        elements.push(
          <Box
            key={`tbl_${blockIndex}_${elements.length}`}
            sx={{
              border: "1px solid rgba(255,255,255,0.15)",
              borderRadius: 2,
              overflow: "hidden",
              mb: 2,
            }}
          >
            {filteredRows.map((cells, rowIdx) => (
              <Box
                key={rowIdx}
                sx={{
                  display: "grid",
                  gridTemplateColumns: `repeat(${cells.length}, minmax(0, 1fr))`,
                  bgcolor:
                    rowIdx === 0
                      ? "rgba(142,92,255,0.25)"
                      : "transparent",
                  borderBottom:
                    rowIdx === filteredRows.length - 1
                      ? "none"
                      : "1px solid rgba(255,255,255,0.06)",
                }}
              >
                {cells.map((cell, ci) => (
                  <Box
                    key={ci}
                    sx={{ px: 1.5, py: 1, fontSize: 14 }}
                    dangerouslySetInnerHTML={{
                      __html: formatInlineToHtml(cell),
                    }}
                  />
                ))}
              </Box>
            ))}
          </Box>
        );
      }
      continue;
    }

    // Bullet list: -, *, +
    if (/^\s*[-*+]\s+/.test(line)) {
      flushParagraph(paragraphBuffer);
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*+]\s+/, "").trim());
        i++;
      }
      elements.push(
        <Box
          key={`ul_${blockIndex}_${elements.length}`}
          component="ul"
          sx={{ pl: 3, mb: 1.5, mt: 0.5 }}
        >
          {items.map((txt, idx) => (
            <Box
              key={idx}
              component="li"
              sx={{ mb: 0.5, fontSize: 15 }}
              dangerouslySetInnerHTML={{
                __html: formatInlineToHtml(txt),
              }}
            />
          ))}
        </Box>
      );
      continue;
    }

    // Numbered list: 1. 2. 3.
    if (/^\s*\d+\.\s+/.test(line)) {
      flushParagraph(paragraphBuffer);
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, "").trim());
        i++;
      }
      elements.push(
        <Box
          key={`ol_${blockIndex}_${elements.length}`}
          component="ol"
          sx={{ pl: 3, mb: 1.5, mt: 0.5 }}
        >
          {items.map((txt, idx) => (
            <Box
              key={idx}
              component="li"
              sx={{ mb: 0.5, fontSize: 15 }}
              dangerouslySetInnerHTML={{
                __html: formatInlineToHtml(txt),
              }}
            />
          ))}
        </Box>
      );
      continue;
    }

    // Default: part of a paragraph
    paragraphBuffer.push(line);
    i++;
  }

  flushParagraph(paragraphBuffer);
  return elements;
}

// =======================================================
// SUBJECTS PAGE
// =======================================================

const SubjectsPage: React.FC = () => {
  const [lessons, setLessons] = useState<LessonSummary[]>([]);
  const [selectedLesson, setSelectedLesson] = useState<LessonDetail | null>(
    null
  );
  const [loadingList, setLoadingList] = useState(true);
  const [loadingLesson, setLoadingLesson] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [lessonDialogOpen, setLessonDialogOpen] = useState(false);
  const [savingStatus, setSavingStatus] = useState<"" | "started" | "completed">(
    ""
  );
  const [snackbarMsg, setSnackbarMsg] = useState<string | null>(null);

  // Load lesson summaries
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoadingList(true);
        setError(null);

        // sync from GitHub (safe to ignore errors)
        try {
          await syncLessonsFromGithub();
        } catch (e) {
          console.warn("syncLessonsFromGithub failed (ignored)", e);
        }

        const data = await listLessons();
        if (!cancelled) {
          setLessons(data);
        }
      } catch (e: any) {
        if (!cancelled) {
          setError(e?.message ?? "Failed to fetch lessons.");
        }
      } finally {
        if (!cancelled) setLoadingList(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const openLesson = async (id: string) => {
    setLoadingLesson(true);
    setSelectedLesson(null);
    try {
      const detail = await getLessonDetail(id);
      setSelectedLesson(detail);
      setLessonDialogOpen(true);
    } catch (e) {
      console.error(e);
      setError("Could not load lesson.");
    } finally {
      setLoadingLesson(false);
    }
  };

  const closeLesson = () => {
    setLessonDialogOpen(false);
  };

  const markProgress = async (status: "started" | "completed") => {
    if (!selectedLesson) return;
    try {
      setSavingStatus(status);
      setSnackbarMsg(null);
      await recordAttempt({
        user_id: DEMO_USER_ID,
        lesson_id: selectedLesson.lesson_id,
        status,
        score: status === "completed" ? 1 : 0,
      });

      setSnackbarMsg(
        status === "completed"
          ? "Lesson marked as completed! 🎉"
          : "Lesson marked as started."
      );
    } catch (e) {
      console.error(e);
      setSnackbarMsg("Failed to record progress. Please try again.");
    } finally {
      setSavingStatus("");
    }
  };

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} gutterBottom>
        Jac Book Lessons
      </Typography>
      <Typography variant="subtitle1" color="grey.400" gutterBottom>
        Browse curated Jac chapters. Click a lesson to open it in a full-page
        reader, with clean text and embedded code editors.
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Grid container spacing={3} mt={1}>
        {/* LESSON LIST */}
        <Grid item xs={12} md={4}>
          <Card>
            <CardHeader
              title="Chapters"
              subheader={
                loadingList ? "Syncing from GitHub..." : `Total: ${lessons.length}`
              }
              action={
                loadingLesson && <CircularProgress size={20} color="secondary" />
              }
            />
            <CardContent sx={{ maxHeight: 450, overflowY: "auto", pr: 1 }}>
              {loadingList ? (
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "center",
                    py: 4,
                  }}
                >
                  <CircularProgress size={24} />
                </Box>
              ) : lessons.length === 0 ? (
                <Typography color="grey.500">
                  No lessons found. Make sure the backend has synced from GitHub.
                </Typography>
              ) : (
                lessons.map((l) => (
                  <Paper
                    key={l.lesson_id}
                    sx={{
                      p: 1.3,
                      mb: 1,
                      cursor: "pointer",
                      borderRadius: 2,
                      "&:hover": {
                        borderColor: "secondary.main",
                        bgcolor: "rgba(63,224,197,0.06)",
                      },
                    }}
                    variant="outlined"
                    onClick={() => openLesson(l.lesson_id)}
                  >
                    <Typography fontWeight={600}>{l.title}</Typography>
                    <Typography variant="body2" color="grey.400">
                      {l.description}
                    </Typography>
                  </Paper>
                ))
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Right side just hints that full page will open */}
        <Grid item xs={12} md={8}>
          {!selectedLesson && (
            <Typography color="grey.500" sx={{ mt: 2 }}>
              Select a Jac Book chapter on the left to view it in full-page mode.
            </Typography>
          )}
        </Grid>
      </Grid>

      {/* FULL-PAGE LESSON READER */}
      <Dialog fullScreen open={lessonDialogOpen} onClose={closeLesson}>
        <AppBar
          sx={{
            position: "relative",
            background:
              "linear-gradient(90deg, rgba(5,5,25,0.98), rgba(10,10,50,0.98))",
          }}
        >
          <Toolbar>
            <IconButton edge="start" color="inherit" onClick={closeLesson}>
              <CloseIcon />
            </IconButton>
            <Typography sx={{ ml: 2, flex: 1 }} variant="h6" component="div">
              {selectedLesson?.title ?? "Lesson"}
            </Typography>
            <Button
              color="inherit"
              onClick={() => markProgress("started")}
              disabled={savingStatus === "started"}
              sx={{ mr: 1 }}
            >
              {savingStatus === "started" ? "Saving..." : "Mark started"}
            </Button>
            <Button
              color="secondary"
              variant="contained"
              onClick={() => markProgress("completed")}
              disabled={savingStatus === "completed"}
            >
              {savingStatus === "completed" ? "Saving..." : "Mark completed"}
            </Button>
          </Toolbar>
        </AppBar>

        <DialogContent
          sx={{
            bgcolor: "background.default",
            p: { xs: 2, md: 4 },
          }}
        >
          {!selectedLesson ? (
            <Typography color="grey.500">Loading lesson content…</Typography>
          ) : (
            <Box sx={{ maxWidth: 900, mx: "auto" }}>
              {selectedLesson.description && (
                <Typography
                  variant="subtitle1"
                  color="grey.300"
                  sx={{ mb: 2 }}
                >
                  {selectedLesson.description}
                </Typography>
              )}

              {parseLessonContent(selectedLesson.content).map((block, idx) =>
                block.type === "text" ? (
                  <React.Fragment key={idx}>
                    {renderTextBlock(block.value, idx)}
                  </React.Fragment>
                ) : (
                  <CodeBlockEditor
                    key={idx}
                    code={block.value}
                    language={block.language}
                  />
                )
              )}
            </Box>
          )}
        </DialogContent>
      </Dialog>

      <Snackbar
        open={!!snackbarMsg}
        autoHideDuration={3000}
        onClose={() => setSnackbarMsg(null)}
      >
        <Alert
          severity="success"
          sx={{ width: "100%" }}
          onClose={() => setSnackbarMsg(null)}
        >
          {snackbarMsg}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default SubjectsPage;
