"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  Code2,
  Headphones,
  LayoutGrid,
  MessageSquareWarning,
  Mic,
  Play,
  Plus,
  Shield,
  Square,
  Volume2,
  XCircle,
} from "lucide-react";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { studioService } from "@/services/phase8.service";
import type {
  AudioSession,
  CodingChallenge,
  CodingSubmission,
  DebateSession,
  StudyBoard,
} from "@/types/phase8";

type StudioTab = "board" | "debate" | "audio" | "coding";

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function WorkspaceStudioView({
  workspaceId,
  workspaceName,
}: {
  workspaceId: string;
  workspaceName?: string;
}) {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<StudioTab>("coding");

  // --- Board state ---
  const [selectedBoardId, setSelectedBoardId] = useState<string | null>(null);
  const [stickyLabel, setStickyLabel] = useState("");

  // --- Debate state ---
  const [debateTopic, setDebateTopic] = useState("Data Structures Trade-offs");
  const [debateProp, setDebateProp] = useState(
    "Stacks are more foundational than queues in programming language execution.",
  );
  const [debateStance, setDebateStance] = useState<"for" | "against">("for");
  const [activeDebateId, setActiveDebateId] = useState<string | null>(null);
  const [argumentInput, setArgumentInput] = useState("");

  // --- Voice & Podcast state ---
  const [voiceInput, setVoiceInput] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [podcastTitle, setPodcastTitle] = useState("Workspace Deep Dive Episode");
  const [podcastTopic, setPodcastTopic] = useState("");
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  // --- Coding Lab state ---
  const [codingTopic, setCodingTopic] = useState("Stack");
  const [codingDiff, setCodingDiff] = useState<"easy" | "medium" | "hard">("easy");
  const [selectedChallengeId, setSelectedChallengeId] = useState<string | null>(null);
  const [codeDraft, setCodeDraft] = useState<string>("");
  const [latestSubmission, setLatestSubmission] = useState<CodingSubmission | null>(null);

  // Queries
  const boardsQuery = useQuery({
    queryKey: ["studio", workspaceId, "boards"],
    queryFn: () => studioService.listBoards(workspaceId),
    enabled: tab === "board",
  });

  const debatesQuery = useQuery({
    queryKey: ["studio", workspaceId, "debates"],
    queryFn: () => studioService.listDebates(workspaceId),
    enabled: tab === "debate",
  });

  const audioQuery = useQuery({
    queryKey: ["studio", workspaceId, "audio"],
    queryFn: () => studioService.listAudioSessions(workspaceId),
    enabled: tab === "audio",
  });

  const challengesQuery = useQuery({
    queryKey: ["studio", workspaceId, "challenges"],
    queryFn: () => studioService.listCodingChallenges(workspaceId),
    enabled: tab === "coding",
  });

  const activeBoard: StudyBoard | null =
    (boardsQuery.data ?? []).find((b) => b.id === selectedBoardId) ??
    boardsQuery.data?.[0] ??
    null;

  const activeDebate: DebateSession | null =
    (debatesQuery.data ?? []).find((d) => d.id === activeDebateId) ??
    debatesQuery.data?.[0] ??
    null;

  const activeChallenge: CodingChallenge | null =
    (challengesQuery.data ?? []).find((c) => c.id === selectedChallengeId) ??
    challengesQuery.data?.[0] ??
    null;

  // Board mutations
  const syncBoardMutation = useMutation({
    mutationFn: () =>
      studioService.createBoardFromKnowledge(workspaceId, "Knowledge Concept Board"),
    onSuccess: (created) => {
      setSelectedBoardId(created.id);
      void queryClient.invalidateQueries({ queryKey: ["studio", workspaceId, "boards"] });
    },
  });

  const addStickyMutation = useMutation({
    mutationFn: () => {
      if (!activeBoard) throw new Error("No active board");
      const nextNodes = [
        ...activeBoard.nodes,
        {
          id: `sticky-${Date.now()}`,
          label: stickyLabel.trim(),
          node_type: "sticky" as const,
          x: 100 + ((activeBoard.nodes.length * 75) % 480),
          y: 80 + ((activeBoard.nodes.length * 55) % 260),
          notes: "Added on interactive board",
        },
      ];
      return studioService.updateBoard(activeBoard.id, { nodes: nextNodes });
    },
    onSuccess: () => {
      setStickyLabel("");
      void queryClient.invalidateQueries({ queryKey: ["studio", workspaceId, "boards"] });
    },
  });

  // Debate mutations
  const createDebateMutation = useMutation({
    mutationFn: () =>
      studioService.createDebate(workspaceId, {
        topic: debateTopic.trim(),
        proposition: debateProp.trim(),
        user_stance: debateStance,
      }),
    onSuccess: (created) => {
      setActiveDebateId(created.id);
      void queryClient.invalidateQueries({ queryKey: ["studio", workspaceId, "debates"] });
    },
  });

  const turnMutation = useMutation({
    mutationFn: () => {
      if (!activeDebate) throw new Error("No active debate");
      return studioService.addDebateTurn(activeDebate.id, argumentInput.trim());
    },
    onSuccess: () => {
      setArgumentInput("");
      void queryClient.invalidateQueries({ queryKey: ["studio", workspaceId, "debates"] });
    },
  });

  const finishDebateMutation = useMutation({
    mutationFn: (id: string) => studioService.finishDebate(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["studio", workspaceId, "debates"] });
    },
  });

  // Voice & Podcast mutations
  const voiceTurnMutation = useMutation({
    mutationFn: () =>
      studioService.createVoiceTurn(workspaceId, { transcript: voiceInput.trim() }),
    onSuccess: (sess) => {
      setVoiceInput("");
      void queryClient.invalidateQueries({ queryKey: ["studio", workspaceId, "audio"] });
      playAudioSession(sess);
    },
  });

  const podcastMutation = useMutation({
    mutationFn: () =>
      studioService.createPodcast(workspaceId, {
        title: podcastTitle.trim(),
        focus_topic: podcastTopic.trim() || undefined,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["studio", workspaceId, "audio"] });
    },
  });

  // Coding Lab mutations
  const genChallengeMutation = useMutation({
    mutationFn: () =>
      studioService.generateCodingChallenge(workspaceId, {
        topic: codingTopic.trim() || undefined,
        difficulty: codingDiff,
      }),
    onSuccess: (created) => {
      setSelectedChallengeId(created.id);
      setCodeDraft(created.starter_code);
      setLatestSubmission(null);
      void queryClient.invalidateQueries({ queryKey: ["studio", workspaceId, "challenges"] });
    },
  });

  const runCodeMutation = useMutation({
    mutationFn: () => {
      if (!activeChallenge) throw new Error("No challenge selected");
      const codeToRun = codeDraft || activeChallenge.starter_code;
      return studioService.submitCode(activeChallenge.id, codeToRun);
    },
    onSuccess: (sub) => {
      setLatestSubmission(sub);
    },
  });

  // Browser Web Speech API helpers (client-side, zero cloud cost)
  const startMicRecognition = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => BrowserSpeechRecognition;
      webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
    };
    const Rec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Rec) return;
    const rec = new Rec();
    rec.lang = "en-US";
    rec.interimResults = false;
    rec.onresult = (ev) => {
      const text = ev.results?.[0]?.[0]?.transcript;
      if (text) setVoiceInput(text);
    };
    rec.onerror = () => setIsListening(false);
    rec.onend = () => setIsListening(false);
    setIsListening(true);
    rec.start();
  };

  const stopSpeech = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingId(null);
  };

  const playAudioSession = (session: AudioSession) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    setSpeakingId(session.id);
    const fullText = session.transcript_segments
      .map((s) => `${s.speaker} says: ${s.text}`)
      .join(". ");
    const utter = new SpeechSynthesisUtterance(fullText);
    utter.onend = () => setSpeakingId(null);
    utter.onerror = () => setSpeakingId(null);
    window.speechSynthesis.speak(utter);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Interactive Learning Studio
          </h1>
          <p className="text-sm text-slate-600">
            Coding Lab sandbox, AI Board, Critical-Thinking Debate, and Voice / Podcast
            {workspaceName ? ` · ${workspaceName}` : ""}.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: "coding", label: "Coding Lab", icon: Code2 },
              { id: "board", label: "AI Board", icon: LayoutGrid },
              { id: "debate", label: "AI Debate", icon: MessageSquareWarning },
              { id: "audio", label: "Voice & Podcast", icon: Headphones },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <Button
                key={item.id}
                type="button"
                size="sm"
                variant={tab === item.id ? "default" : "outline"}
                onClick={() => setTab(item.id)}
              >
                <Icon className="mr-1.5 h-3.5 w-3.5" />
                {item.label}
              </Button>
            );
          })}
        </div>
      </div>

      {/* ================= TAB 1: CODING LAB ================= */}
      {tab === "coding" && (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base">Isolated Python Coding Lab</CardTitle>
                  <CardDescription>
                    Executes code strictly in an isolated child sandbox (AST policy + timeout + no
                    network/filesystem). Never executed inside the main API process.
                  </CardDescription>
                </div>
                <Badge variant="success">
                  <Shield className="mr-1 h-3.5 w-3.5" />
                  Sandboxed
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="flex flex-wrap items-end gap-3">
              <div className="min-w-48 flex-1 space-y-1">
                <Label htmlFor="code-topic">Topic / Concept</Label>
                <Input
                  id="code-topic"
                  value={codingTopic}
                  onChange={(e) => setCodingTopic(e.target.value)}
                  placeholder="Stack, Queue, Arrays..."
                />
              </div>
              <div className="w-36 space-y-1">
                <Label htmlFor="code-diff">Difficulty</Label>
                <Select
                  id="code-diff"
                  value={codingDiff}
                  onChange={(e) =>
                    setCodingDiff(e.target.value as "easy" | "medium" | "hard")
                  }
                >
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </Select>
              </div>
              <Button
                type="button"
                disabled={genChallengeMutation.isPending}
                onClick={() => genChallengeMutation.mutate()}
              >
                <Plus className="mr-1.5 h-4 w-4" />
                Generate Challenge
              </Button>
            </CardContent>
          </Card>

          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-1">
              <CardHeader>
                <CardTitle className="text-base">
                  Challenges ({challengesQuery.data?.length ?? 0})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {challengesQuery.isPending ? (
                  <Skeleton className="h-32 w-full" />
                ) : (challengesQuery.data ?? []).length === 0 ? (
                  <p className="text-sm text-slate-500">
                    Generate your first coding challenge above.
                  </p>
                ) : (
                  (challengesQuery.data ?? []).map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setSelectedChallengeId(c.id);
                        setCodeDraft(c.starter_code);
                        setLatestSubmission(null);
                      }}
                      className={`w-full rounded-lg border p-3 text-left text-sm ${
                        activeChallenge?.id === c.id
                          ? "border-slate-900 bg-slate-50"
                          : "border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      <p className="font-semibold text-slate-900">{c.title}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        {c.language} · {c.difficulty} · {c.test_cases.length} tests
                      </p>
                    </button>
                  ))
                )}
              </CardContent>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-base">
                  {activeChallenge ? activeChallenge.title : "Select a Challenge"}
                </CardTitle>
                {activeChallenge && (
                  <CardDescription>{activeChallenge.prompt}</CardDescription>
                )}
              </CardHeader>
              <CardContent className="space-y-4">
                {activeChallenge ? (
                  <>
                    <Textarea
                      rows={11}
                      className="font-mono text-xs"
                      value={codeDraft || activeChallenge.starter_code}
                      onChange={(e) => setCodeDraft(e.target.value)}
                    />
                    <div className="flex justify-end">
                      <Button
                        type="button"
                        disabled={runCodeMutation.isPending}
                        onClick={() => runCodeMutation.mutate()}
                      >
                        <Play className="mr-1.5 h-4 w-4" />
                        {runCodeMutation.isPending ? "Running in Sandbox..." : "Run & Grade"}
                      </Button>
                    </div>

                    {latestSubmission && (
                      <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <Badge
                            variant={
                              latestSubmission.status === "passed"
                                ? "success"
                                : "danger"
                            }
                          >
                            {latestSubmission.status.toUpperCase()} ·{" "}
                            {latestSubmission.passed_tests}/{latestSubmission.total_tests} tests
                          </Badge>
                          <span className="text-xs text-slate-500">
                            {latestSubmission.execution_ms} ms · {latestSubmission.sandbox_provider}
                          </span>
                        </div>
                        {latestSubmission.stderr && (
                          <pre className="overflow-x-auto rounded bg-red-50 p-2 text-xs text-red-700">
                            {latestSubmission.stderr}
                          </pre>
                        )}
                        <div className="space-y-1.5">
                          {latestSubmission.test_results.map((tr) => (
                            <div
                              key={tr.name}
                              className="flex items-center justify-between rounded border border-slate-200 bg-white px-3 py-1.5 text-xs"
                            >
                              <span className="flex items-center gap-1.5 font-medium">
                                {tr.passed ? (
                                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                                ) : (
                                  <XCircle className="h-3.5 w-3.5 text-red-600" />
                                )}
                                {tr.name}
                              </span>
                              <span className="text-slate-600">
                                {tr.passed ? "Passed" : tr.error ?? "Failed"}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <p className="text-sm text-slate-500">
                    Pick or generate a coding challenge to begin.
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* ================= TAB 2: AI INTERACTIVE BOARD ================= */}
      {tab === "board" && (
        <div className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle className="text-base">
                  {activeBoard ? activeBoard.title : "AI Interactive Concept Board"}
                </CardTitle>
                <CardDescription>
                  Persist visual concept nodes, relations, and sticky notes directly in PostgreSQL.
                </CardDescription>
              </div>
              <Button
                type="button"
                size="sm"
                disabled={syncBoardMutation.isPending}
                onClick={() => syncBoardMutation.mutate()}
              >
                <Plus className="mr-1.5 h-4 w-4" />
                Generate from Knowledge Graph
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              {activeBoard ? (
                <>
                  <div className="flex gap-2">
                    <Input
                      placeholder="Add a sticky note to the board..."
                      value={stickyLabel}
                      onChange={(e) => setStickyLabel(e.target.value)}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      disabled={!stickyLabel.trim() || addStickyMutation.isPending}
                      onClick={() => addStickyMutation.mutate()}
                    >
                      Add Node
                    </Button>
                  </div>
                  <div className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-50">
                    <svg viewBox="0 0 720 420" className="h-[380px] w-full">
                      {activeBoard.edges.map((edge) => {
                        const s = activeBoard.nodes.find((n) => n.id === edge.source);
                        const t = activeBoard.nodes.find((n) => n.id === edge.target);
                        if (!s || !t) return null;
                        return (
                          <line
                            key={edge.id}
                            x1={s.x}
                            y1={s.y}
                            x2={t.x}
                            y2={t.y}
                            stroke="#94a3b8"
                            strokeWidth="1.5"
                          />
                        );
                      })}
                      {activeBoard.nodes.map((node) => (
                        <g key={node.id} transform={`translate(${node.x}, ${node.y})`}>
                          <rect
                            x={-72}
                            y={-22}
                            width={144}
                            height={44}
                            rx={10}
                            fill={node.node_type === "sticky" ? "#fef3c7" : "#ffffff"}
                            stroke={node.node_type === "sticky" ? "#d97706" : "#0f172a"}
                            strokeWidth="1.5"
                          />
                          <text
                            textAnchor="middle"
                            dominantBaseline="middle"
                            className="fill-slate-900 text-[11px] font-medium"
                          >
                            {node.label.slice(0, 20)}
                          </text>
                        </g>
                      ))}
                    </svg>
                  </div>
                </>
              ) : (
                <p className="text-sm text-slate-500">
                  Click &quot;Generate from Knowledge Graph&quot; to create your first visual board.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* ================= TAB 3: AI DEBATE ================= */}
      {tab === "debate" && (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle className="text-base">Start Critical-Thinking Debate</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-1">
                <Label htmlFor="deb-topic">Topic</Label>
                <Input
                  id="deb-topic"
                  value={debateTopic}
                  onChange={(e) => setDebateTopic(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="deb-prop">Proposition</Label>
                <Textarea
                  id="deb-prop"
                  rows={3}
                  value={debateProp}
                  onChange={(e) => setDebateProp(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="deb-stance">Your Stance</Label>
                <Select
                  id="deb-stance"
                  value={debateStance}
                  onChange={(e) => setDebateStance(e.target.value as "for" | "against")}
                >
                  <option value="for">For (Pro)</option>
                  <option value="against">Against (Con)</option>
                </Select>
              </div>
              <Button
                type="button"
                className="w-full"
                disabled={createDebateMutation.isPending}
                onClick={() => createDebateMutation.mutate()}
              >
                Start Grounded Debate
              </Button>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base">
                    {activeDebate ? activeDebate.topic : "Debate Arena"}
                  </CardTitle>
                  {activeDebate && (
                    <CardDescription>{activeDebate.proposition}</CardDescription>
                  )}
                </div>
                {activeDebate && activeDebate.status === "active" && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => finishDebateMutation.mutate(activeDebate.id)}
                  >
                    Finish &amp; Score
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {activeDebate ? (
                <>
                  {activeDebate.rubric_scores.overall !== undefined && (
                    <div className="grid grid-cols-4 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-center text-xs">
                      <div>
                        <p className="text-slate-500">Clarity</p>
                        <p className="font-bold">{activeDebate.rubric_scores.clarity}%</p>
                      </div>
                      <div>
                        <p className="text-slate-500">Reasoning</p>
                        <p className="font-bold">{activeDebate.rubric_scores.reasoning}%</p>
                      </div>
                      <div>
                        <p className="text-slate-500">Evidence</p>
                        <p className="font-bold">{activeDebate.rubric_scores.evidence}%</p>
                      </div>
                      <div>
                        <p className="text-slate-500">Overall</p>
                        <p className="font-bold text-slate-900">
                          {activeDebate.rubric_scores.overall}%
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="space-y-3">
                    {activeDebate.turns.map((t) => (
                      <div
                        key={t.id}
                        className={`rounded-lg border p-3 text-sm ${
                          t.speaker === "user"
                            ? "border-slate-900 bg-slate-900 text-white"
                            : "border-slate-200 bg-white text-slate-800"
                        }`}
                      >
                        <p className="text-xs font-semibold uppercase opacity-70">
                          {t.speaker === "user" ? "Your Argument" : "AI Opponent"}
                        </p>
                        <p className="mt-1 whitespace-pre-wrap">{t.content}</p>
                        {t.critique_notes && (
                          <p className="mt-2 text-xs opacity-75">{t.critique_notes}</p>
                        )}
                      </div>
                    ))}
                  </div>

                  {activeDebate.summary_feedback && (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
                      {activeDebate.summary_feedback}
                    </div>
                  )}

                  {activeDebate.status === "active" && (
                    <div className="space-y-2">
                      <Textarea
                        rows={3}
                        placeholder="Write your evidence-based rebuttal..."
                        value={argumentInput}
                        onChange={(e) => setArgumentInput(e.target.value)}
                      />
                      <Button
                        type="button"
                        disabled={argumentInput.trim().length < 5 || turnMutation.isPending}
                        onClick={() => turnMutation.mutate()}
                      >
                        Submit Rebuttal
                      </Button>
                    </div>
                  )}
                </>
              ) : (
                <p className="text-sm text-slate-500">Start a debate session on the left.</p>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* ================= TAB 4: VOICE TUTOR & PODCAST ================= */}
      {tab === "audio" && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">AI Voice Tutor (Web Speech API)</CardTitle>
                <CardDescription>
                  Speak via browser microphone or type your question; receive grounded spoken
                  explanations.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <Textarea
                  rows={3}
                  placeholder="Click Mic or type a question to ask the Voice Tutor..."
                  value={voiceInput}
                  onChange={(e) => setVoiceInput(e.target.value)}
                />
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={startMicRecognition}
                    disabled={isListening}
                  >
                    <Mic className="mr-1.5 h-4 w-4" />
                    {isListening ? "Listening..." : "Speak"}
                  </Button>
                  <Button
                    type="button"
                    disabled={voiceInput.trim().length < 2 || voiceTurnMutation.isPending}
                    onClick={() => voiceTurnMutation.mutate()}
                  >
                    Ask Voice Tutor
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">AI Audio Podcast Generator</CardTitle>
                <CardDescription>
                  Generate a 2-host study podcast grounded in your workspace documents.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <Input
                  placeholder="Episode title"
                  value={podcastTitle}
                  onChange={(e) => setPodcastTitle(e.target.value)}
                />
                <Input
                  placeholder="Focus topic (optional)"
                  value={podcastTopic}
                  onChange={(e) => setPodcastTopic(e.target.value)}
                />
                <Button
                  type="button"
                  disabled={!podcastTitle.trim() || podcastMutation.isPending}
                  onClick={() => podcastMutation.mutate()}
                >
                  <Headphones className="mr-1.5 h-4 w-4" />
                  Generate 2-Host Podcast
                </Button>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Audio &amp; Podcast Library</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {audioQuery.isPending ? (
                <Skeleton className="h-28 w-full" />
              ) : (audioQuery.data ?? []).length === 0 ? (
                <p className="text-sm text-slate-500">
                  No voice turns or podcast episodes generated yet.
                </p>
              ) : (
                (audioQuery.data ?? []).map((sess) => (
                  <div
                    key={sess.id}
                    className="space-y-2 rounded-lg border border-slate-200 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold text-slate-900">{sess.title}</p>
                        <p className="text-xs text-slate-500">
                          {sess.mode} · ~{sess.duration_seconds}s · provider: {sess.speech_provider}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        {speakingId === sess.id ? (
                          <Button type="button" size="sm" variant="outline" onClick={stopSpeech}>
                            <Square className="mr-1 h-3.5 w-3.5" />
                            Stop
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => playAudioSession(sess)}
                          >
                            <Volume2 className="mr-1 h-3.5 w-3.5" />
                            Play TTS
                          </Button>
                        )}
                      </div>
                    </div>
                    <div className="space-y-1.5 text-sm">
                      {sess.transcript_segments.map((seg, i) => (
                        <p key={`${sess.id}-${i}`} className="text-slate-700">
                          <span className="font-semibold text-slate-900">{seg.speaker}:</span>{" "}
                          {seg.text}
                        </p>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
