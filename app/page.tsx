'use client'

import React, { useState, useCallback, useRef, useEffect } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'
import { FiFileText, FiEdit3, FiLayout, FiUsers, FiBookOpen, FiStar, FiCopy, FiCheck, FiAlertCircle, FiLoader, FiTrash2, FiZap, FiActivity, FiMessageSquare, FiTrendingUp, FiTarget, FiHash } from 'react-icons/fi'
import { HiSparkles } from 'react-icons/hi'

// --- Constants ---
const AGENT_ID = '699a2c8e7a83a1f004cc0d46'

// --- Types ---
interface AnalysisData {
  tone: string
  style: string
  structure: string
  key_themes: string[]
  sentiment: string
  readability: string
  target_audience: string
  distinctive_patterns: string
}

interface ContentResult {
  analysis: AnalysisData
  generated_content: string
  summary: string
}

// --- Sample Data ---
const SAMPLE_CONTENT = `The art of storytelling has evolved dramatically in the digital age. What once required a campfire and a captive audience now demands algorithms, engagement metrics, and platform-specific formatting. Yet, at its core, the fundamental human need to share experiences remains unchanged.

Modern content creators must balance authenticity with optimization. They craft narratives that resonate emotionally while adhering to SEO best practices. The best among them manage to do both seamlessly, creating content that feels genuine even as it climbs search rankings.

Consider the rise of micro-content: TikTok videos, Twitter threads, Instagram carousels. Each format imposes constraints that, paradoxically, can enhance creativity. A 60-second video forces concision. A tweet thread demands clarity. An Instagram carousel requires visual storytelling alongside text.

The democratization of publishing means everyone has a voice, but standing out requires more than just having something to say. It requires understanding your audience deeply, speaking their language, and delivering value consistently. The content landscape rewards those who combine expertise with empathy.`

const SAMPLE_RESULT: ContentResult = {
  analysis: {
    tone: 'Reflective and analytical with an optimistic undertone. The writing balances intellectual observation with accessible language, creating a thoughtful yet engaging reading experience.',
    style: 'Essay-style expository prose with a conversational edge. Uses rhetorical devices like parallelism and contrast effectively. Employs short punchy sentences alongside longer complex ones for rhythm.',
    structure: 'Four-paragraph structure with clear progression: introduction (historical context), core tension (authenticity vs. optimization), examples (micro-content formats), and conclusion (call to action). Each paragraph builds on the previous.',
    key_themes: ['Digital storytelling evolution', 'Authenticity vs. optimization', 'Content format constraints', 'Audience understanding', 'Democratization of publishing', 'Creative constraints'],
    sentiment: 'Predominantly positive with nuanced acknowledgment of challenges. The overall sentiment conveys cautious optimism about the future of content creation while recognizing the complexities involved.',
    readability: 'Grade 10-12 reading level. Accessible to educated general audience. Sentence length varies well between 8-25 words. Vocabulary is sophisticated but not exclusionary. Good use of concrete examples to illustrate abstract concepts.',
    target_audience: 'Content creators, digital marketers, and media professionals aged 25-45. Also appeals to aspiring writers and anyone interested in the intersection of technology and creative expression.',
    distinctive_patterns: 'Frequent use of contrast and juxtaposition (old vs. new, authentic vs. optimized). Employs rule-of-three lists. Favors active voice. Uses present tense for immediacy. Tends toward declarative statements followed by elaboration.'
  },
  generated_content: '## The Quiet Revolution of Audio Content\n\nIn an era dominated by visual media, audio content is staging a remarkable comeback. Podcasts, audiobooks, and voice-first experiences are reshaping how we consume information, one earphone at a time.\n\nThe intimacy of the human voice creates connections that text and video struggle to replicate. A podcast host speaking directly into your ears during a morning commute builds a parasocial relationship that feels genuinely personal. This intimacy is audio\'s superpower.\n\nConsider the constraints that make audio unique: no visual cues means every word must paint a picture. No skimming means structure must guide the listener forward. No replay button (in practice) means clarity trumps cleverness. These limitations, much like the constraints of micro-content formats, paradoxically enhance creativity.\n\nThe audio revolution rewards those who understand that in a world of visual noise, sometimes the most powerful content is the kind you can close your eyes to experience.',
  summary: 'This content sample demonstrates a skilled editorial voice that blends analytical thinking with accessible prose. The writing excels at making complex media observations feel intuitive through concrete examples and rhetorical contrast. The style is well-suited for thought leadership content targeting media and marketing professionals.'
}

// --- Markdown Renderer ---
function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">
        {part}
      </strong>
    ) : (
      part
    )
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return (
            <h4 key={i} className="font-semibold text-sm mt-3 mb-1 text-teal-300">
              {line.slice(4)}
            </h4>
          )
        if (line.startsWith('## '))
          return (
            <h3 key={i} className="font-semibold text-base mt-3 mb-1 text-teal-200">
              {line.slice(3)}
            </h3>
          )
        if (line.startsWith('# '))
          return (
            <h2 key={i} className="font-bold text-lg mt-4 mb-2 text-teal-100">
              {line.slice(2)}
            </h2>
          )
        if (line.startsWith('- ') || line.startsWith('* '))
          return (
            <li key={i} className="ml-4 list-disc text-sm text-gray-300">
              {formatInline(line.slice(2))}
            </li>
          )
        if (/^\d+\.\s/.test(line))
          return (
            <li key={i} className="ml-4 list-decimal text-sm text-gray-300">
              {formatInline(line.replace(/^\d+\.\s/, ''))}
            </li>
          )
        if (!line.trim()) return <div key={i} className="h-1" />
        return (
          <p key={i} className="text-sm text-gray-300 leading-relaxed">
            {formatInline(line)}
          </p>
        )
      })}
    </div>
  )
}

// --- Error Boundary ---
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-950 text-gray-100">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-gray-400 mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-teal-600 text-white rounded-md text-sm hover:bg-teal-500 transition-colors"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// --- Analysis Card Component ---
function AnalysisCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <Card className="bg-gray-900/50 border-gray-800 hover:border-teal-500/30 transition-all duration-300 hover:shadow-lg hover:shadow-teal-500/5">
      <CardContent className="p-4">
        <div className="flex items-center gap-2 mb-2">
          <div className="text-teal-400">{icon}</div>
          <span className="text-xs font-medium uppercase tracking-wider text-gray-500">{label}</span>
        </div>
        <p className="text-sm text-gray-300 leading-relaxed">{value || 'N/A'}</p>
      </CardContent>
    </Card>
  )
}

// --- Agent Status Component ---
function AgentStatus({ isActive }: { isActive: boolean }) {
  return (
    <Card className="bg-gray-900/50 border-gray-800">
      <CardContent className="p-4">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <div className={cn("w-2 h-2 rounded-full", isActive ? "bg-teal-400 animate-pulse" : "bg-gray-600")} />
            <span className="text-xs font-medium text-gray-400">Content Analyzer Agent</span>
          </div>
          <span className="text-xs text-gray-600">|</span>
          <span className="text-xs text-gray-500 font-mono">{AGENT_ID.slice(0, 12)}...</span>
          <Badge variant="outline" className={cn("text-xs ml-auto", isActive ? "border-teal-500/30 text-teal-400" : "border-gray-700 text-gray-500")}>
            {isActive ? 'Processing' : 'Ready'}
          </Badge>
        </div>
      </CardContent>
    </Card>
  )
}

// --- Main Page ---
export default function Page() {
  const [content, setContent] = useState('')
  const [mode, setMode] = useState<'analyze' | 'analyze_create'>('analyze')
  const [topic, setTopic] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<ContentResult | null>(null)
  const [copied, setCopied] = useState(false)
  const [showSample, setShowSample] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const copiedTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (copiedTimeoutRef.current) clearTimeout(copiedTimeoutRef.current)
    }
  }, [])

  // Handle sample data toggle
  useEffect(() => {
    if (showSample) {
      setContent(SAMPLE_CONTENT)
      setMode('analyze_create')
      setTopic('The rise of audio content and podcasting')
      setResult(SAMPLE_RESULT)
      setError(null)
    } else {
      setContent('')
      setTopic('')
      setResult(null)
      setError(null)
      setMode('analyze')
    }
  }, [showSample])

  const handleAnalyze = useCallback(async () => {
    if (!content.trim()) {
      setError('Please paste some content to analyze.')
      return
    }

    setLoading(true)
    setError(null)
    setResult(null)
    setActiveAgentId(AGENT_ID)

    let prompt: string
    if (mode === 'analyze') {
      prompt = `Analyze the following content sample thoroughly. Identify tone, style, structure, key themes, sentiment, readability, target audience, and distinctive patterns. Do not generate new content, set generated_content to empty string.\n\nContent:\n${content}`
    } else {
      prompt = `Analyze the following content sample thoroughly. Then create new content about: ${topic || 'a related topic'} matching the analyzed style and patterns.\n\nContent:\n${content}`
    }

    try {
      const apiResult = await callAIAgent(prompt, AGENT_ID)
      setActiveAgentId(null)

      if (apiResult.success && apiResult?.response?.result) {
        let parsed = apiResult.response.result as Record<string, unknown>

        // If result is a string, try to parse it
        if (typeof parsed === 'string') {
          try {
            parsed = JSON.parse(parsed)
          } catch {
            // If can't parse, treat as plain text summary
            setResult({
              analysis: {
                tone: 'N/A',
                style: 'N/A',
                structure: 'N/A',
                key_themes: [],
                sentiment: 'N/A',
                readability: 'N/A',
                target_audience: 'N/A',
                distinctive_patterns: 'N/A'
              },
              generated_content: '',
              summary: parsed as unknown as string
            })
            setLoading(false)
            return
          }
        }

        // Safely extract analysis fields
        const analysis = (parsed?.analysis as Record<string, unknown>) || {}
        const contentResult: ContentResult = {
          analysis: {
            tone: (analysis?.tone as string) || 'N/A',
            style: (analysis?.style as string) || 'N/A',
            structure: (analysis?.structure as string) || 'N/A',
            key_themes: Array.isArray(analysis?.key_themes) ? (analysis.key_themes as string[]) : [],
            sentiment: (analysis?.sentiment as string) || 'N/A',
            readability: (analysis?.readability as string) || 'N/A',
            target_audience: (analysis?.target_audience as string) || 'N/A',
            distinctive_patterns: (analysis?.distinctive_patterns as string) || 'N/A'
          },
          generated_content: (parsed?.generated_content as string) || '',
          summary: (parsed?.summary as string) || ''
        }

        setResult(contentResult)
      } else {
        setError(apiResult?.error || apiResult?.response?.message || 'Analysis failed. Please try again.')
      }
    } catch (err) {
      setActiveAgentId(null)
      setError(err instanceof Error ? err.message : 'An unexpected error occurred.')
    }

    setLoading(false)
  }, [content, mode, topic])

  const handleCopy = useCallback((text: string) => {
    navigator.clipboard.writeText(text)
    setCopied(true)
    if (copiedTimeoutRef.current) clearTimeout(copiedTimeoutRef.current)
    copiedTimeoutRef.current = setTimeout(() => setCopied(false), 2000)
  }, [])

  const handleClear = useCallback(() => {
    setContent('')
    setTopic('')
    setResult(null)
    setError(null)
    setMode('analyze')
    setShowSample(false)
  }, [])

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-gray-950 text-gray-100">
        {/* Header */}
        <header className="border-b border-gray-800 bg-gray-950/80 backdrop-blur-sm sticky top-0 z-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-teal-500/10 rounded-lg border border-teal-500/20">
                  <FiFileText className="w-6 h-6 text-teal-400" />
                </div>
                <div>
                  <h1 className="text-xl font-bold text-gray-100">Content Analyzer</h1>
                  <p className="text-xs text-gray-500">AI-powered content analysis and generation</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Label htmlFor="sample-toggle" className="text-xs text-gray-500 cursor-pointer">Sample Data</Label>
                <Switch
                  id="sample-toggle"
                  checked={showSample}
                  onCheckedChange={setShowSample}
                />
              </div>
            </div>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
          {/* Input Section */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Content Input */}
            <div className="lg:col-span-2">
              <Card className="bg-gray-900/50 border-gray-800">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-gray-300 flex items-center gap-2">
                    <FiEdit3 className="w-4 h-4 text-teal-400" />
                    Content Sample
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Textarea
                    placeholder="Paste the content you want to analyze here... The AI will examine its tone, style, structure, themes, sentiment, readability, target audience, and distinctive patterns."
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    disabled={loading}
                    className="min-h-[200px] bg-gray-950/50 border-gray-800 text-gray-200 placeholder:text-gray-600 resize-y focus:border-teal-500/50 focus:ring-teal-500/20"
                    rows={10}
                  />
                  <div className="flex items-center justify-between text-xs text-gray-600">
                    <span>{content.length > 0 ? `${content.length} characters` : 'No content yet'}</span>
                    <span>{content.trim().split(/\s+/).filter(Boolean).length} words</span>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Controls */}
            <div className="space-y-4">
              {/* Mode Selection */}
              <Card className="bg-gray-900/50 border-gray-800">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-gray-300 flex items-center gap-2">
                    <FiZap className="w-4 h-4 text-teal-400" />
                    Analysis Mode
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <button
                    onClick={() => setMode('analyze')}
                    disabled={loading}
                    className={cn(
                      "w-full text-left p-3 rounded-lg border transition-all duration-200 text-sm",
                      mode === 'analyze'
                        ? "bg-teal-500/10 border-teal-500/30 text-teal-300"
                        : "bg-gray-950/30 border-gray-800 text-gray-400 hover:border-gray-700"
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <FiTarget className="w-4 h-4" />
                      <span className="font-medium">Analyze Only</span>
                    </div>
                    <p className="text-xs mt-1 opacity-70">Break down tone, style, themes, and more</p>
                  </button>

                  <button
                    onClick={() => setMode('analyze_create')}
                    disabled={loading}
                    className={cn(
                      "w-full text-left p-3 rounded-lg border transition-all duration-200 text-sm",
                      mode === 'analyze_create'
                        ? "bg-teal-500/10 border-teal-500/30 text-teal-300"
                        : "bg-gray-950/30 border-gray-800 text-gray-400 hover:border-gray-700"
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <HiSparkles className="w-4 h-4" />
                      <span className="font-medium">Analyze & Create</span>
                    </div>
                    <p className="text-xs mt-1 opacity-70">Analyze, then generate new content in the same style</p>
                  </button>

                  {mode === 'analyze_create' && (
                    <div className="space-y-2 pt-1">
                      <Label className="text-xs text-gray-500">Topic for new content</Label>
                      <Textarea
                        placeholder="e.g., The future of remote work culture..."
                        value={topic}
                        onChange={(e) => setTopic(e.target.value)}
                        disabled={loading}
                        className="min-h-[80px] bg-gray-950/50 border-gray-800 text-gray-200 placeholder:text-gray-600 text-sm resize-none focus:border-teal-500/50 focus:ring-teal-500/20"
                        rows={3}
                      />
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Action Buttons */}
              <div className="space-y-2">
                <Button
                  onClick={handleAnalyze}
                  disabled={loading || !content.trim()}
                  className="w-full bg-teal-600 hover:bg-teal-500 text-white border-0 transition-all duration-200 disabled:opacity-40"
                >
                  {loading ? (
                    <span className="flex items-center gap-2">
                      <FiLoader className="w-4 h-4 animate-spin" />
                      Analyzing content...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <FiActivity className="w-4 h-4" />
                      Analyze Content
                    </span>
                  )}
                </Button>
                {(result || content) && (
                  <Button
                    onClick={handleClear}
                    disabled={loading}
                    variant="outline"
                    className="w-full border-gray-800 text-gray-400 hover:text-gray-200 hover:border-gray-700 hover:bg-gray-900/50"
                  >
                    <FiTrash2 className="w-4 h-4 mr-2" />
                    Clear All
                  </Button>
                )}
              </div>
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <Card className="bg-red-950/30 border-red-500/30">
              <CardContent className="p-4 flex items-start gap-3">
                <FiAlertCircle className="w-5 h-5 text-red-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-medium text-red-300">Analysis Error</p>
                  <p className="text-xs text-red-400/80 mt-1">{error}</p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Loading State */}
          {loading && (
            <Card className="bg-gray-900/50 border-gray-800">
              <CardContent className="p-8 flex flex-col items-center gap-4">
                <div className="relative">
                  <div className="w-12 h-12 border-2 border-teal-500/20 rounded-full" />
                  <div className="w-12 h-12 border-2 border-teal-400 border-t-transparent rounded-full animate-spin absolute inset-0" />
                </div>
                <div className="text-center">
                  <p className="text-sm font-medium text-gray-300">Analyzing your content</p>
                  <p className="text-xs text-gray-500 mt-1">This may take a moment depending on content length</p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Results */}
          {result && !loading && (
            <div className="space-y-6">
              {/* Summary */}
              {result.summary && (
                <Card className="bg-gray-900/50 border-gray-800">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium text-gray-300 flex items-center gap-2">
                      <FiMessageSquare className="w-4 h-4 text-teal-400" />
                      Summary
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="bg-gray-950/40 rounded-lg p-4 border border-gray-800/50">
                      {renderMarkdown(result.summary)}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Key Themes */}
              {Array.isArray(result?.analysis?.key_themes) && result.analysis.key_themes.length > 0 && (
                <Card className="bg-gray-900/50 border-gray-800">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium text-gray-300 flex items-center gap-2">
                      <FiHash className="w-4 h-4 text-teal-400" />
                      Key Themes
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {result.analysis.key_themes.map((theme, index) => (
                        <Badge
                          key={index}
                          variant="outline"
                          className="border-teal-500/30 text-teal-300 bg-teal-500/5 px-3 py-1 text-xs"
                        >
                          {theme}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Analysis Grid */}
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <FiActivity className="w-4 h-4 text-teal-400" />
                  <h2 className="text-sm font-medium text-gray-300">Detailed Analysis</h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  <AnalysisCard
                    icon={<FiTrendingUp className="w-4 h-4" />}
                    label="Tone"
                    value={result?.analysis?.tone || 'N/A'}
                  />
                  <AnalysisCard
                    icon={<FiEdit3 className="w-4 h-4" />}
                    label="Style"
                    value={result?.analysis?.style || 'N/A'}
                  />
                  <AnalysisCard
                    icon={<FiLayout className="w-4 h-4" />}
                    label="Structure"
                    value={result?.analysis?.structure || 'N/A'}
                  />
                  <AnalysisCard
                    icon={<FiStar className="w-4 h-4" />}
                    label="Sentiment"
                    value={result?.analysis?.sentiment || 'N/A'}
                  />
                  <AnalysisCard
                    icon={<FiBookOpen className="w-4 h-4" />}
                    label="Readability"
                    value={result?.analysis?.readability || 'N/A'}
                  />
                  <AnalysisCard
                    icon={<FiUsers className="w-4 h-4" />}
                    label="Target Audience"
                    value={result?.analysis?.target_audience || 'N/A'}
                  />
                </div>
                {/* Distinctive Patterns - full width */}
                <div className="mt-4">
                  <Card className="bg-gray-900/50 border-gray-800 hover:border-teal-500/30 transition-all duration-300 hover:shadow-lg hover:shadow-teal-500/5">
                    <CardContent className="p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="text-teal-400"><FiStar className="w-4 h-4" /></div>
                        <span className="text-xs font-medium uppercase tracking-wider text-gray-500">Distinctive Patterns</span>
                      </div>
                      <p className="text-sm text-gray-300 leading-relaxed">{result?.analysis?.distinctive_patterns || 'N/A'}</p>
                    </CardContent>
                  </Card>
                </div>
              </div>

              {/* Generated Content */}
              {result.generated_content && (
                <>
                  <Separator className="bg-gray-800" />
                  <Card className="bg-gray-900/50 border-gray-800">
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-sm font-medium text-gray-300 flex items-center gap-2">
                          <HiSparkles className="w-4 h-4 text-teal-400" />
                          Generated Content
                        </CardTitle>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleCopy(result.generated_content)}
                          className="border-gray-700 text-gray-400 hover:text-gray-200 hover:border-gray-600 hover:bg-gray-800 text-xs h-8"
                        >
                          {copied ? (
                            <span className="flex items-center gap-1.5">
                              <FiCheck className="w-3.5 h-3.5 text-teal-400" />
                              Copied!
                            </span>
                          ) : (
                            <span className="flex items-center gap-1.5">
                              <FiCopy className="w-3.5 h-3.5" />
                              Copy
                            </span>
                          )}
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <ScrollArea className="max-h-[400px]">
                        <div className="bg-gray-950/40 rounded-lg p-5 border border-gray-800/50">
                          {renderMarkdown(result.generated_content)}
                        </div>
                      </ScrollArea>
                    </CardContent>
                  </Card>
                </>
              )}
            </div>
          )}

          {/* Empty State */}
          {!result && !loading && !error && !content && (
            <Card className="bg-gray-900/30 border-gray-800 border-dashed">
              <CardContent className="p-12 flex flex-col items-center text-center">
                <div className="p-4 bg-teal-500/5 rounded-full border border-teal-500/10 mb-4">
                  <FiFileText className="w-8 h-8 text-teal-500/40" />
                </div>
                <h3 className="text-lg font-medium text-gray-400 mb-2">Paste your content to get started</h3>
                <p className="text-sm text-gray-600 max-w-md leading-relaxed">
                  Paste any written content -- blog posts, articles, emails, marketing copy -- and the AI will analyze its
                  tone, style, structure, key themes, sentiment, readability, audience, and distinctive patterns. Optionally,
                  generate new content matching the analyzed style.
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowSample(true)}
                  className="mt-6 border-gray-700 text-gray-400 hover:text-gray-200 hover:border-teal-500/30 hover:bg-teal-500/5 text-xs"
                >
                  <HiSparkles className="w-3.5 h-3.5 mr-1.5" />
                  Try with sample content
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Agent Status */}
          <AgentStatus isActive={activeAgentId === AGENT_ID} />
        </main>
      </div>
    </ErrorBoundary>
  )
}
