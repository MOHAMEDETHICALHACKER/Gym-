import { FormEvent, useState } from 'react';
import { Brain, Image as ImageIcon, Zap } from 'lucide-react';

type AiTab = 'quick' | 'think' | 'image';

export function AiStudioPanel() {
  const [tab, setTab] = useState<AiTab>('quick');

  // Low-latency gemini-3.5-flash-lite
  const [quickPrompt, setQuickPrompt] = useState('');
  const [quickResult, setQuickResult] = useState<string | null>(null);
  const [quickMeta, setQuickMeta] = useState<string | null>(null);

  // High thinking gemini-4-carbon
  const [thinkPrompt, setThinkPrompt] = useState('');
  const [thinkFocus, setThinkFocus] = useState<
    'WORKOUT_ARCHITECTURE' | 'NUTRITION_PLAN' | 'RETENTION_STRATEGY' | 'SECURITY_AUDIT'
  >('WORKOUT_ARCHITECTURE');
  const [thinkResult, setThinkResult] = useState<string | null>(null);
  const [thinkMeta, setThinkMeta] = useState<string | null>(null);

  // Image generation gemini-nano-banana-3 (1K / 2K / 4K)
  const [imgPrompt, setImgPrompt] = useState('');
  const [imageSize, setImageSize] = useState<'1K' | '2K' | '4K'>('1K');
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '1:1' | '4:3' | '3:4'>('16:9');
  const [imgUrl, setImgUrl] = useState<string | null>(null);
  const [imgMeta, setImgMeta] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleQuick = async (e: FormEvent) => {
    e.preventDefault();
    if (!quickPrompt.trim()) return;
    setLoading(true);
    setError(null);
    setQuickResult(null);
    try {
      const res = await fetch('/api/ai/quick', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: quickPrompt.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      setQuickResult(data.text);
      setQuickMeta(`${data.model} · ${data.latencyMs} ms`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleThink = async (e: FormEvent) => {
    e.preventDefault();
    if (!thinkPrompt.trim()) return;
    setLoading(true);
    setError(null);
    setThinkResult(null);
    try {
      const res = await fetch('/api/ai/think', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: thinkPrompt.trim(), focus: thinkFocus }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      setThinkResult(data.text);
      setThinkMeta(`${data.model} · thinkingLevel: high · ${data.latencyMs} ms`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleImage = async (e: FormEvent) => {
    e.preventDefault();
    if (!imgPrompt.trim()) return;
    setLoading(true);
    setError(null);
    setImgUrl(null);
    try {
      const res = await fetch('/api/ai/image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: imgPrompt.trim(), imageSize, aspectRatio }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      setImgUrl(data.imageUrl);
      setImgMeta(`${data.model} · ${data.imageSize} · ${data.aspectRatio} · ${data.latencyMs} ms`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image generation failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2 p-1 rounded-lg bg-[#111111] border border-[#262626] w-fit">
        <button
          type="button"
          onClick={() => { setTab('quick'); setError(null); }}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs font-semibold transition-colors ${
            tab === 'quick' ? 'bg-[#FFD400] text-[#050505]' : 'text-[#A3A3A3] hover:text-white'
          }`}
        >
          <Zap className="h-4 w-4" />
          Fast Replies
        </button>
        <button
          type="button"
          onClick={() => { setTab('think'); setError(null); }}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs font-semibold transition-colors ${
            tab === 'think' ? 'bg-[#FFD400] text-[#050505]' : 'text-[#A3A3A3] hover:text-white'
          }`}
        >
          <Brain className="h-4 w-4" />
          Deep Thinking
        </button>
        <button
          type="button"
          onClick={() => { setTab('image'); setError(null); }}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs font-semibold transition-colors ${
            tab === 'image' ? 'bg-[#FFD400] text-[#050505]' : 'text-[#A3A3A3] hover:text-white'
          }`}
        >
          <ImageIcon className="h-4 w-4" />
          Image Generator
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-amber-700/70 bg-amber-950/30 px-4 py-3 text-sm text-amber-200">
          {error}
        </div>
      )}

      {tab === 'quick' && (
        <div className="rounded-xl border border-[#262626] bg-[#111111] p-6 space-y-5">
          <div>
            <h3 className="font-display text-2xl font-bold">Low-Latency Gym Assistant</h3>
            <p className="text-xs text-[#A3A3A3] mt-1">
              Powered server-side by <span className="font-mono text-[#FFD400]">gemini-3.5-flash-lite</span> for instant enquiry replies, warm-up ideas, and quick front-desk guidance.
            </p>
          </div>
          <form onSubmit={handleQuick} className="space-y-4">
            <label htmlFor="ai-quick-input" className="sr-only">Quick question</label>
            <textarea
              id="ai-quick-input"
              rows={3}
              value={quickPrompt}
              onChange={(e) => setQuickPrompt(e.target.value)}
              placeholder="e.g. Draft a polite follow-up message for a new gym enquiry interested in strength training."
              className="w-full rounded-lg border border-[#262626] bg-[#181818] px-3.5 py-2.5 text-sm text-white focus:border-[#FFD400] focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-[#FFD400] px-5 py-2.5 text-sm font-bold text-[#050505] hover:bg-[#E6BF00] disabled:opacity-60"
            >
              {loading ? 'Generating...' : 'Send Quick Prompt'}
            </button>
          </form>
          {quickResult && (
            <div className="rounded-lg border border-[#262626] bg-[#181818] p-4 space-y-2">
              <p className="text-xs font-mono text-[#FFD400]">{quickMeta}</p>
              <p className="text-sm text-[#D4D4D4] whitespace-pre-wrap leading-relaxed">{quickResult}</p>
            </div>
          )}
        </div>
      )}

      {tab === 'think' && (
        <div className="rounded-xl border border-[#262626] bg-[#111111] p-6 space-y-5">
          <div>
            <h3 className="font-display text-2xl font-bold">Deep Thinking Planner</h3>
            <p className="text-xs text-[#A3A3A3] mt-1">
              Powered server-side by <span className="font-mono text-[#FFD400]">gemini-4-carbon</span> with <span className="font-mono">thinkingLevel: HIGH</span> for complex multi-week training, nutrition, retention, and security reasoning. Requires a paid API key in Settings &gt; Secrets.
            </p>
          </div>
          <form onSubmit={handleThink} className="space-y-4">
            <div>
              <label htmlFor="ai-think-focus" className="block text-xs text-[#A3A3A3] mb-1">Reasoning Domain</label>
              <select
                id="ai-think-focus"
                value={thinkFocus}
                onChange={(e) => setThinkFocus(e.target.value as typeof thinkFocus)}
                className="rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-sm text-white focus:border-[#FFD400] focus:outline-none"
              >
                <option value="WORKOUT_ARCHITECTURE">Periodized Workout Architecture</option>
                <option value="NUTRITION_PLAN">Nutrition & Macro Strategy</option>
                <option value="RETENTION_STRATEGY">Member Retention & Growth</option>
                <option value="SECURITY_AUDIT">Security Architecture Review</option>
              </select>
            </div>
            <label htmlFor="ai-think-input" className="sr-only">Complex query</label>
            <textarea
              id="ai-think-input"
              rows={4}
              value={thinkPrompt}
              onChange={(e) => setThinkPrompt(e.target.value)}
              placeholder="Describe the complex training, nutrition, business, or security scenario you want reasoned through..."
              className="w-full rounded-lg border border-[#262626] bg-[#181818] px-3.5 py-2.5 text-sm text-white focus:border-[#FFD400] focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-[#FFD400] px-5 py-2.5 text-sm font-bold text-[#050505] hover:bg-[#E6BF00] disabled:opacity-60"
            >
              {loading ? 'Thinking deeply...' : 'Run Deep Analysis'}
            </button>
          </form>
          {thinkResult && (
            <div className="rounded-lg border border-[#262626] bg-[#181818] p-4 space-y-2">
              <p className="text-xs font-mono text-[#FFD400]">{thinkMeta}</p>
              <p className="text-sm text-[#D4D4D4] whitespace-pre-wrap leading-relaxed">{thinkResult}</p>
            </div>
          )}
        </div>
      )}

      {tab === 'image' && (
        <div className="rounded-xl border border-[#262626] bg-[#111111] p-6 space-y-5">
          <div>
            <h3 className="font-display text-2xl font-bold">High-Quality Gym Visual Generator</h3>
            <p className="text-xs text-[#A3A3A3] mt-1">
              Powered server-side by <span className="font-mono text-[#FFD400]">gemini-nano-banana-3</span> with selectable <span className="font-mono">1K</span>, <span className="font-mono">2K</span>, and <span className="font-mono">4K</span> output resolutions. Requires a paid API key in Settings &gt; Secrets.
            </p>
          </div>
          <form onSubmit={handleImage} className="space-y-4">
            <div className="flex flex-wrap items-center gap-6">
              <div>
                <p className="text-xs text-[#A3A3A3] mb-1.5">Image Size</p>
                <div className="flex items-center gap-1.5 p-1 rounded-lg bg-[#181818] border border-[#262626]">
                  {(['1K', '2K', '4K'] as const).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setImageSize(sz)}
                      className={`px-3.5 py-1.5 rounded-md text-xs font-mono font-semibold transition-colors ${
                        imageSize === sz ? 'bg-[#FFD400] text-[#050505]' : 'text-[#A3A3A3] hover:text-white'
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label htmlFor="ai-aspect" className="block text-xs text-[#A3A3A3] mb-1.5">Aspect Ratio</label>
                <select
                  id="ai-aspect"
                  value={aspectRatio}
                  onChange={(e) => setAspectRatio(e.target.value as typeof aspectRatio)}
                  className="rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-xs text-white focus:border-[#FFD400] focus:outline-none"
                >
                  <option value="16:9">16:9 Banner</option>
                  <option value="4:3">4:3 Card</option>
                  <option value="1:1">1:1 Square</option>
                  <option value="3:4">3:4 Portrait</option>
                </select>
              </div>
            </div>
            <label htmlFor="ai-img-prompt" className="sr-only">Image prompt</label>
            <textarea
              id="ai-img-prompt"
              rows={3}
              value={imgPrompt}
              onChange={(e) => setImgPrompt(e.target.value)}
              placeholder="e.g. Moody commercial photo of a matte black dumbbell rack with warm yellow rim light inside Vishy Fitness Centre."
              className="w-full rounded-lg border border-[#262626] bg-[#181818] px-3.5 py-2.5 text-sm text-white focus:border-[#FFD400] focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-[#FFD400] px-5 py-2.5 text-sm font-bold text-[#050505] hover:bg-[#E6BF00] disabled:opacity-60"
            >
              {loading ? 'Generating image...' : `Generate ${imageSize} Image`}
            </button>
          </form>
          {imgUrl && (
            <div className="space-y-2">
              <p className="text-xs font-mono text-[#FFD400]">{imgMeta}</p>
              <div className="rounded-xl overflow-hidden border border-[#262626] bg-[#050505]">
                <img src={imgUrl} alt="Generated gym visual" className="w-full max-h-[520px] object-contain" />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
