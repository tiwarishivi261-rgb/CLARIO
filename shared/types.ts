export type VerificationStatus = 'CONFIRMED' | 'UNCLEAR' | 'MISSING';

export type QuestionPriority = 'High' | 'Medium' | 'Low';

export type RadarCategory =
  | 'VAGUE_TERM'
  | 'MISSING_INFO'
  | 'CONFLICTING_BUDGET'
  | 'CONTRADICTORY_INSTRUCTION'
  | 'INCOMPLETE_TECHNICAL';

export type ConflictCertainty = 'POTENTIAL_CONFLICT' | 'CONFIRMED_CONTRADICTION' | 'AMBIGUITY' | 'MISSING_GAP';

export type DetectionOrigin = 'AI' | 'RULE' | 'HYBRID';

export type ReconciliationOutcome = 'CLARIFIED' | 'CONFLICT' | 'UNCLEAR';

export interface FieldAnalysis {
  key: CoreFieldKey;
  label: string;
  value: string | null;
  status: VerificationStatus;
  evidence: string | null;
  evidenceVerified: boolean;
  downgradedReason?: string;
  notes?: string;
}

export type CoreFieldKey =
  | 'project_type'
  | 'budget'
  | 'deadline'
  | 'target_platform'
  | 'design_expectations'
  | 'deliverables'
  | 'client_responsibilities'
  | 'technical_constraints';

export interface RequirementItem {
  id: string;
  title: string;
  description: string;
  category: string;
  status: VerificationStatus;
  evidence: string | null;
  evidenceVerified: boolean;
  downgradedReason?: string;
  source?: 'INITIAL' | 'RECONCILIATION';
}

export interface VagueTermItem {
  term: string;
  evidence: string;
  evidenceVerified: boolean;
  whyVague: string;
  suggestedClarification: string;
  origin: DetectionOrigin;
}

export interface RadarFinding {
  id: string;
  category: RadarCategory;
  certainty: ConflictCertainty;
  severity: QuestionPriority;
  title: string;
  description: string;
  evidence: string[];
  origin: DetectionOrigin;
  resolutionNeeded: string;
}

export interface ClarificationQuestion {
  id: string;
  question: string;
  priority: QuestionPriority;
  reason: string;
  targetField?: string;
  resolved?: boolean;
}

export interface ReconciliationEntry {
  id: string;
  targetLabel: string;
  targetField?: CoreFieldKey;
  outcome: ReconciliationOutcome;
  previousStatement: string | null;
  newStatement: string;
  replyEvidence: string | null;
  replyEvidenceVerified: boolean;
  explanation: string;
  updatedValue?: string | null;
  preservedConflict?: {
    statementA: string;
    statementB: string;
  };
}

export interface ReconciliationRound {
  id: string;
  timestamp: string;
  clientReplyText: string;
  summary: string;
  clarified: ReconciliationEntry[];
  conflicts: ReconciliationEntry[];
  unclear: ReconciliationEntry[];
  preservedUnresolvedQuestions: ClarificationQuestion[];
}

export interface ProjectBriefData {
  generatedAt: string;
  updatedAt: string;
  projectOverview: string;
  confirmedRequirements: Array<{ label: string; detail: string; evidence: string | null }>;
  unclearRequirements: Array<{ label: string; detail: string; evidence: string | null }>;
  missingInformation: string[];
  budget: string;
  deadline: string;
  deliverables: string[];
  clientResponsibilities: string[];
  technicalConstraints: string[];
  pendingQuestions: ClarificationQuestion[];
  conflictsRequiringDecision: Array<{
    title: string;
    statementA: string;
    statementB: string;
    explanation: string;
  }>;
  markdownText: string;
}

export interface AnalysisSummaryStats {
  confirmedCount: number;
  unclearCount: number;
  missingCount: number;
  verifiedEvidenceCount: number;
  unverifiedDowngradedCount: number;
  radarIssueCount: number;
  confirmedContradictionCount: number;
  potentialConflictCount: number;
  questionCount: number;
  highPriorityQuestionCount: number;
}

export interface AnalysisResult {
  id: string;
  createdAt: string;
  updatedAt: string;
  title: string;
  modelUsed: string;
  originalRequest: string;
  projectSummary: string;
  coreFields: FieldAnalysis[];
  requirements: RequirementItem[];
  missingInformation: string[];
  vagueTerms: VagueTermItem[];
  radarFindings: RadarFinding[];
  questions: ClarificationQuestion[];
  reconciliationHistory: ReconciliationRound[];
  brief: ProjectBriefData;
  stats: AnalysisSummaryStats;
}

export interface ApiErrorResponse {
  error: string;
  code:
    | 'EMPTY_INPUT'
    | 'INPUT_TOO_LONG'
    | 'MISSING_API_KEY'
    | 'AUTH_ERROR'
    | 'QUOTA_EXCEEDED'
    | 'TIMEOUT'
    | 'INVALID_JSON'
    | 'MODEL_ERROR'
    | 'INVALID_REQUEST';
  retryable: boolean;
}
