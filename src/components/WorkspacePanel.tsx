import { FormEvent, useEffect, useState } from 'react';
import { Calendar, Mail, RefreshCw, Send, Trash2 } from 'lucide-react';
import {
  CalendarEventSummary,
  createCalendarEvent,
  deleteCalendarEvent,
  GmailMessageSummary,
  listCalendarEvents,
  listRecentEmails,
  sendGmailMessage,
} from '../lib/workspaceApi';
import { ConfirmDialog, GoogleSignInButton } from './BrandAssets';

interface WorkspacePanelProps {
  accessToken: string | null;
  onReconnect: () => void;
  isSigningIn: boolean;
  defaultRecipient?: string;
  defaultSubject?: string;
  defaultBody?: string;
}

export function WorkspacePanel({
  accessToken,
  onReconnect,
  isSigningIn,
  defaultRecipient = '',
  defaultSubject = '',
  defaultBody = '',
}: WorkspacePanelProps) {
  const [tab, setTab] = useState<'gmail' | 'calendar'>('gmail');
  const [emails, setEmails] = useState<GmailMessageSummary[]>([]);
  const [events, setEvents] = useState<CalendarEventSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Compose email state
  const [to, setTo] = useState(defaultRecipient);
  const [subject, setSubject] = useState(defaultSubject);
  const [body, setBody] = useState(defaultBody);

  // Create calendar event state
  const [evTitle, setEvTitle] = useState('');
  const [evDate, setEvDate] = useState(new Date().toISOString().slice(0, 10));
  const [evStartTime, setEvStartTime] = useState('09:00');
  const [evEndTime, setEvEndTime] = useState('10:00');
  const [evDesc, setEvDesc] = useState('');

  // Mandatory explicit confirmation dialog before any mutating Workspace action
  const [confirmAction, setConfirmAction] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    run: () => Promise<void>;
  } | null>(null);

  useEffect(() => {
    if (defaultRecipient) setTo(defaultRecipient);
    if (defaultSubject) setSubject(defaultSubject);
    if (defaultBody) setBody(defaultBody);
  }, [defaultRecipient, defaultSubject, defaultBody]);

  const loadWorkspace = async () => {
    if (!accessToken) return;
    setLoading(true);
    setError(null);
    try {
      if (tab === 'gmail') {
        const list = await listRecentEmails(accessToken, 8);
        setEmails(list);
      } else {
        const list = await listCalendarEvents(accessToken, 10);
        setEvents(list);
      }
    } catch (err) {
      if (err instanceof Error && err.message === 'AUTH_EXPIRED') {
        setError('Your Google session expired. Please reconnect to refresh Gmail and Calendar access.');
      } else {
        setError(err instanceof Error ? err.message : 'Unable to load Workspace data.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (accessToken) {
      void loadWorkspace();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken, tab]);

  if (!accessToken) {
    return (
      <div className="rounded-xl border border-[#262626] bg-[#111111] p-8 text-center">
        <div className="flex justify-center gap-3 text-[#FFD400] mb-4">
          <Mail className="h-6 w-6" />
          <Calendar className="h-6 w-6" />
        </div>
        <h3 className="font-display text-3xl font-bold">Connect Gmail & Google Calendar</h3>
        <p className="mt-2 text-sm text-[#A3A3A3] max-w-lg mx-auto">
          Access tokens are held strictly in memory and never saved to browser storage. Re-authenticate with Google to read/send member emails and schedule training sessions.
        </p>
        <div className="mt-6 flex justify-center">
          <GoogleSignInButton onClick={onReconnect} disabled={isSigningIn} label="Connect Google Workspace" />
        </div>
      </div>
    );
  }

  const handleSendEmailRequest = (e: FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setError(null);
    if (!to.trim() || !subject.trim() || !body.trim()) {
      setError('Enter recipient email, subject, and message body.');
      return;
    }
    setConfirmAction({
      title: 'Send email via Gmail?',
      description: `Send "${subject.trim()}" to ${to.trim()} from your connected Gmail account?`,
      confirmLabel: 'Send Email',
      run: async () => {
        await sendGmailMessage(accessToken, to.trim(), subject.trim(), body.trim());
        setNotice(`Email sent to ${to.trim()}.`);
        setTo('');
        setSubject('');
        setBody('');
        await loadWorkspace();
      },
    });
  };

  const handleCreateEventRequest = (e: FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setError(null);
    if (!evTitle.trim() || !evDate) {
      setError('Provide a session title and date.');
      return;
    }
    const startIso = new Date(`${evDate}T${evStartTime}:00`).toISOString();
    const endIso = new Date(`${evDate}T${evEndTime}:00`).toISOString();
    setConfirmAction({
      title: 'Add session to Google Calendar?',
      description: `Create "${evTitle.trim()}" on ${evDate} (${evStartTime}–${evEndTime}) in your primary calendar?`,
      confirmLabel: 'Create Event',
      run: async () => {
        await createCalendarEvent(accessToken, {
          summary: evTitle.trim(),
          description: evDesc.trim(),
          startIso,
          endIso,
        });
        setNotice(`Scheduled "${evTitle.trim()}" in Google Calendar.`);
        setEvTitle('');
        setEvDesc('');
        await loadWorkspace();
      },
    });
  };

  const handleDeleteEventRequest = (ev: CalendarEventSummary) => {
    setConfirmAction({
      title: 'Delete calendar event?',
      description: `Permanently remove "${ev.summary}" from your Google Calendar?`,
      confirmLabel: 'Delete Event',
      run: async () => {
        await deleteCalendarEvent(accessToken, ev.id);
        setNotice(`Deleted "${ev.summary}".`);
        await loadWorkspace();
      },
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2 p-1 rounded-lg bg-[#111111] border border-[#262626]">
          <button
            type="button"
            onClick={() => setTab('gmail')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs font-semibold transition-colors ${
              tab === 'gmail' ? 'bg-[#FFD400] text-[#050505]' : 'text-[#A3A3A3] hover:text-white'
            }`}
          >
            <Mail className="h-4 w-4" />
            Gmail
          </button>
          <button
            type="button"
            onClick={() => setTab('calendar')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs font-semibold transition-colors ${
              tab === 'calendar' ? 'bg-[#FFD400] text-[#050505]' : 'text-[#A3A3A3] hover:text-white'
            }`}
          >
            <Calendar className="h-4 w-4" />
            Google Calendar
          </button>
        </div>
        <button
          type="button"
          onClick={() => void loadWorkspace()}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-[#262626] bg-[#111111] px-3.5 py-2 text-xs font-medium text-white hover:border-[#FFD400]"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {notice && (
        <div className="rounded-lg border border-emerald-700/60 bg-emerald-950/40 px-4 py-3 text-xs text-emerald-200">
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-red-800 bg-red-950/40 px-4 py-3 text-xs text-red-300 flex items-center justify-between gap-3">
          <span>{error}</span>
          <button type="button" onClick={onReconnect} className="underline text-[#FFD400] shrink-0">
            Reconnect
          </button>
        </div>
      )}

      {tab === 'gmail' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form onSubmit={handleSendEmailRequest} className="rounded-xl border border-[#262626] bg-[#111111] p-6 space-y-4">
            <h3 className="font-display text-2xl font-bold">Send Member Email</h3>
            <div>
              <label htmlFor="ws-to" className="block text-xs text-[#A3A3A3] mb-1">Recipient</label>
              <input
                id="ws-to"
                type="email"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                placeholder="member@example.com"
                className="w-full rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-sm text-white focus:border-[#FFD400] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="ws-subject" className="block text-xs text-[#A3A3A3] mb-1">Subject</label>
              <input
                id="ws-subject"
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Membership Renewal Reminder"
                className="w-full rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-sm text-white focus:border-[#FFD400] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="ws-body" className="block text-xs text-[#A3A3A3] mb-1">Message</label>
              <textarea
                id="ws-body"
                rows={4}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Write a clear message..."
                className="w-full rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-sm text-white focus:border-[#FFD400] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-[#FFD400] px-5 py-2.5 text-sm font-bold text-[#050505] hover:bg-[#E6BF00]"
            >
              <Send className="h-4 w-4" />
              Review & Send
            </button>
          </form>

          <div className="rounded-xl border border-[#262626] bg-[#111111] p-6">
            <h3 className="font-display text-2xl font-bold mb-4">Recent Inbox Messages</h3>
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => <div key={i} className="h-16 rounded-lg bg-[#181818] animate-pulse" />)}
              </div>
            ) : emails.length === 0 ? (
              <p className="text-sm text-[#A3A3A3]">No recent messages found in your inbox.</p>
            ) : (
              <div className="divide-y divide-[#262626]">
                {emails.map((m) => (
                  <div key={m.id} className="py-3">
                    <p className="text-sm font-semibold text-white truncate">{m.subject}</p>
                    <p className="text-xs text-[#FFD400] truncate">{m.from}</p>
                    <p className="text-xs text-[#A3A3A3] mt-1 line-clamp-2">{m.snippet}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form onSubmit={handleCreateEventRequest} className="rounded-xl border border-[#262626] bg-[#111111] p-6 space-y-4">
            <h3 className="font-display text-2xl font-bold">Schedule Training Session</h3>
            <div>
              <label htmlFor="ev-title" className="block text-xs text-[#A3A3A3] mb-1">Session Title</label>
              <input
                id="ev-title"
                type="text"
                value={evTitle}
                onChange={(e) => setEvTitle(e.target.value)}
                placeholder="PT Session — Strength Assessment"
                className="w-full rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-sm text-white focus:border-[#FFD400] focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label htmlFor="ev-date" className="block text-xs text-[#A3A3A3] mb-1">Date</label>
                <input
                  id="ev-date"
                  type="date"
                  value={evDate}
                  onChange={(e) => setEvDate(e.target.value)}
                  className="w-full rounded-lg border border-[#262626] bg-[#181818] px-2.5 py-2 text-xs text-white focus:border-[#FFD400] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="ev-start" className="block text-xs text-[#A3A3A3] mb-1">Start</label>
                <input
                  id="ev-start"
                  type="time"
                  value={evStartTime}
                  onChange={(e) => setEvStartTime(e.target.value)}
                  className="w-full rounded-lg border border-[#262626] bg-[#181818] px-2.5 py-2 text-xs text-white focus:border-[#FFD400] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="ev-end" className="block text-xs text-[#A3A3A3] mb-1">End</label>
                <input
                  id="ev-end"
                  type="time"
                  value={evEndTime}
                  onChange={(e) => setEvEndTime(e.target.value)}
                  className="w-full rounded-lg border border-[#262626] bg-[#181818] px-2.5 py-2 text-xs text-white focus:border-[#FFD400] focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label htmlFor="ev-desc" className="block text-xs text-[#A3A3A3] mb-1">Notes</label>
              <textarea
                id="ev-desc"
                rows={3}
                value={evDesc}
                onChange={(e) => setEvDesc(e.target.value)}
                placeholder="Focus lifts, room, or member notes"
                className="w-full rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-sm text-white focus:border-[#FFD400] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-[#FFD400] px-5 py-2.5 text-sm font-bold text-[#050505] hover:bg-[#E6BF00]"
            >
              <Calendar className="h-4 w-4" />
              Schedule Session
            </button>
          </form>

          <div className="rounded-xl border border-[#262626] bg-[#111111] p-6">
            <h3 className="font-display text-2xl font-bold mb-4">Upcoming Events</h3>
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => <div key={i} className="h-14 rounded-lg bg-[#181818] animate-pulse" />)}
              </div>
            ) : events.length === 0 ? (
              <p className="text-sm text-[#A3A3A3]">No upcoming events on your primary calendar.</p>
            ) : (
              <div className="divide-y divide-[#262626]">
                {events.map((ev) => (
                  <div key={ev.id} className="py-3 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white truncate">{ev.summary}</p>
                      <p className="text-xs text-[#FFD400] font-mono tabular-nums mt-0.5">
                        {ev.start ? new Date(ev.start).toLocaleString() : 'Scheduled'}
                      </p>
                      {ev.description && (
                        <p className="text-xs text-[#A3A3A3] mt-1">{ev.description}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      aria-label={`Delete event ${ev.summary}`}
                      onClick={() => handleDeleteEventRequest(ev)}
                      className="p-2 rounded-lg border border-[#262626] text-[#A3A3A3] hover:text-red-400 hover:border-red-800 shrink-0"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={confirmAction?.title || ''}
        description={confirmAction?.description || ''}
        confirmLabel={confirmAction?.confirmLabel}
        onCancel={() => setConfirmAction(null)}
        onConfirm={() => {
          const action = confirmAction;
          setConfirmAction(null);
          if (!action) return;
          void action.run().catch((err) => {
            setError(err instanceof Error ? err.message : 'Workspace operation failed.');
          });
        }}
      />
    </div>
  );
}
