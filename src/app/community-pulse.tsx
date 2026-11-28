"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { HeartHand, MessageChatCircle, Users01 } from "@untitledui/icons";
import { MinistryAIQuickAction } from "@/components/ministry-ai-quick-action";
import {
  addCommunityPulseFeedback,
  COMMUNITY_PRIORITY_POLL,
  COMMUNITY_PRIORITY_VOTE_UPDATED_EVENT,
  COMMUNITY_NEED_CATEGORIES,
  COMMUNITY_PULSE_UPDATED_EVENT,
  readCommunityPulse,
  readCommunityPriorityVote,
  saveCommunityPriorityVote,
  type CommunityNeedCategory,
  type CommunityPulseEntry,
  type CommunityPriorityId,
} from "@/lib/community-pulse";

export default function CommunityPulsePage() {
  const [entries, setEntries] = useState<CommunityPulseEntry[]>([]);
  const [category, setCategory] = useState<CommunityNeedCategory>(COMMUNITY_NEED_CATEGORIES[0]);
  const [note, setNote] = useState("");
  const [notice, setNotice] = useState("");
  const [savedVote, setSavedVote] = useState<CommunityPriorityId | null>(null);
  const [selectedVote, setSelectedVote] = useState<CommunityPriorityId | null>(null);

  useEffect(() => {
    const refresh = () => setEntries(readCommunityPulse());
    const refreshVote = () => {
      const vote = readCommunityPriorityVote();
      setSavedVote(vote);
      setSelectedVote(vote);
    };
    refresh();
    refreshVote();
    window.addEventListener(COMMUNITY_PULSE_UPDATED_EVENT, refresh);
    window.addEventListener(COMMUNITY_PRIORITY_VOTE_UPDATED_EVENT, refreshVote);
    return () => {
      window.removeEventListener(COMMUNITY_PULSE_UPDATED_EVENT, refresh);
      window.removeEventListener(COMMUNITY_PRIORITY_VOTE_UPDATED_EVENT, refreshVote);
    };
  }, []);

  const categoryCounts = useMemo(() => COMMUNITY_NEED_CATEGORIES.map((label) => ({
    label,
    count: entries.filter((entry) => entry.category === label).length,
  })).sort((a, b) => b.count - a.count), [entries]);
  const localCount = entries.filter((entry) => entry.source === "local").length;
  const topCategory = categoryCounts[0];
  const voteResults = COMMUNITY_PRIORITY_POLL.options.map((option) => ({
    ...option,
    votes: option.sampleVotes + (savedVote === option.id ? 1 : 0),
  }));
  const voteTotal = voteResults.reduce((total, option) => total + option.votes, 0);
  const leadingPriority = [...voteResults].sort((a, b) => b.votes - a.votes)[0];

  function submitFeedback(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!note.trim()) return;
    setEntries(addCommunityPulseFeedback(category, note));
    setNote("");
    setNotice("Anonymous note saved in this browser. It has not been shared with anyone.");
  }

  function submitVote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedVote) return;
    if (!saveCommunityPriorityVote(selectedVote)) {
      setNotice("This browser could not save the vote. Check local storage settings and try again.");
      return;
    }
    setSavedVote(selectedVote);
    setNotice("Your choice is saved on this device. It is not shared with other visitors.");
  }

  return (
    <div className="mp-workspace">
      <section className="mp-page-content mp-pulse-page">
        <div className="mp-page-heading">
          <div>
            <div className="mp-eyebrow">LISTEN FIRST · COMMUNITY CARE</div>
            <h1>Community Pulse</h1>
            <p>Hear what neighbors say would help, then connect those needs to people and programs the church can actually support.</p>
          </div>
          <div className="mp-heading-actions">
            <MinistryAIQuickAction
              action="community-insights"
              label="Find the themes with AI"
              prompt="Act as the Community Listener. Identify repeated needs in the anonymous notes, separate what people actually said from interpretation, and suggest three practical ways the church could listen or respond. Do not diagnose people or assume the whole neighborhood agrees."
              getContext={() => ({
                feedback: entries.slice(0, 20).map(({ category: need, note: feedback, source }) => ({ category: need, feedback: feedback.slice(0, 250), source })),
                countsByCategory: categoryCounts,
                sampleNote: "Entries marked demo are fictional examples, not real community findings.",
              })}
            />
          </div>
        </div>

        <div className="mp-pulse-disclosure">
          <span className="mp-stat-icon"><HeartHand size={17} /></span>
          <p><strong>Listen without collecting names.</strong> This prototype stores notes only in this browser. Do not include names, contact details, or private situations. Running AI analysis sends the anonymous notes to DeepSeek; this page is not monitored for urgent help.</p>
        </div>

        <div className="mp-stats-grid mp-pulse-stats">
          <article className="mp-stat-card"><span className="mp-stat-icon"><MessageChatCircle size={17} /></span><span className="mp-stat-label">Anonymous notes</span><strong>{entries.length}</strong><small>{localCount} added in this browser</small></article>
          <article className="mp-stat-card"><span className="mp-stat-icon"><HeartHand size={17} /></span><span className="mp-stat-label">Most mentioned</span><strong className="mp-stat-text-value">{topCategory?.label ?? "No themes yet"}</strong><small>{topCategory?.count ?? 0} notes in this category</small></article>
          <article className="mp-stat-card"><span className="mp-stat-icon"><Users01 size={17} /></span><span className="mp-stat-label">How this works</span><strong className="mp-stat-text-value">Listen → respond</strong><small>AI suggests options; leaders decide</small></article>
          <article className="mp-stat-card"><span className="mp-stat-icon"><MessageChatCircle size={17} /></span><span className="mp-stat-label">Data source</span><strong className="mp-stat-text-value">{localCount ? "Local + sample" : "Sample only"}</strong><small>Not a live church survey</small></article>
        </div>

        <div className="mp-pulse-layout">
          <section className="mp-panel mp-pulse-themes">
            <div className="mp-panel-heading"><div><span className="mp-eyebrow">WHAT PEOPLE ARE ASKING FOR</span><h2>Needs heard so far</h2></div><span className="mp-report-period">{entries.length} notes</span></div>
            {categoryCounts.map((item) => {
              const percent = entries.length ? Math.round(item.count / entries.length * 100) : 0;
              return <div className="mp-pulse-theme" key={item.label}>
                <div><strong>{item.label}</strong><small>{item.count} {item.count === 1 ? "note" : "notes"} · {percent}% of this sample</small></div>
                <div aria-label={`${percent}%`} className="mp-progress-track"><span style={{ width: `${percent}%` }} /></div>
              </div>;
            })}
            <p className="mp-muted-note">Counts show what was submitted here, not what all neighbors think. Validate priorities with the people you serve.</p>
          </section>

          <section className="mp-panel mp-pulse-form-panel">
            <div className="mp-panel-heading"><div><span className="mp-eyebrow">ADD A VOICE</span><h2>What would help?</h2></div></div>
            <form className="mp-pulse-form" onSubmit={submitFeedback}>
              <label className="mp-field"><span>Choose a broad topic</span><select onChange={(event) => setCategory(event.target.value as CommunityNeedCategory)} value={category}>{COMMUNITY_NEED_CATEGORIES.map((item) => <option key={item}>{item}</option>)}</select></label>
              <label className="mp-field"><span>Share one short, anonymous observation</span><textarea maxLength={350} onChange={(event) => setNote(event.target.value)} placeholder="For example: A monthly evening meal would make it easier for neighbors to meet each other." rows={4} value={note} /></label>
              <div className="mp-pulse-form-footer"><small>{note.length}/350 · No name or email field</small><button className="mp-primary-button" disabled={!note.trim()} type="submit">Save anonymous note</button></div>
              {notice && <p className="mp-pulse-notice" role="status">{notice}</p>}
            </form>
          </section>

          <section className="mp-panel mp-pulse-feed">
            <div className="mp-panel-heading"><div><span className="mp-eyebrow">ANONYMOUS VOICES</span><h2>Recent observations</h2></div><span className="mp-report-period">Newest first</span></div>
            <div className="mp-pulse-feed-list">{entries.slice(0, 10).map((entry) => <article className="mp-pulse-entry" key={entry.id}>
              <span className="mp-pulse-entry-mark"><MessageChatCircle size={15} /></span>
              <div><span className="mp-team-chip">{entry.category}</span><p>{entry.note}</p><small>{entry.source === "demo" ? "Fictional demo note" : "Saved on this device · anonymous"}</small></div>
            </article>)}</div>
          </section>
        </div>

        <section aria-labelledby="community-vote-title" className="mp-panel mp-pulse-vote">
          <div className="mp-panel-heading">
            <div><span className="mp-eyebrow">COMMUNITY PRIORITIES · DEMO POLL</span><h2 id="community-vote-title">{COMMUNITY_PRIORITY_POLL.question}</h2></div>
            <span className="mp-report-period">Example poll</span>
          </div>
          <p className="mp-pulse-vote-intro">Help the team choose one small idea to explore. A ministry leader reviews the result and checks capacity before anything is planned.</p>
          <div className="mp-pulse-vote-grid">
            <form className="mp-pulse-vote-options" onSubmit={submitVote}>
              {COMMUNITY_PRIORITY_POLL.options.map((option) => (
                <label className={`mp-pulse-vote-option${selectedVote === option.id ? " is-selected" : ""}`} key={option.id}>
                  <input checked={selectedVote === option.id} name="community-priority-vote" onChange={() => setSelectedVote(option.id)} type="radio" value={option.id} />
                  <span><strong>{option.label}</strong><small>{option.detail}</small></span>
                </label>
              ))}
              <button className="mp-primary-button" disabled={!selectedVote || selectedVote === savedVote} type="submit">
                {savedVote ? (selectedVote === savedVote ? "Vote saved on this device" : "Update my choice") : "Save my choice on this device"}
              </button>
            </form>
            <div aria-label="Illustrative demo poll results" className="mp-pulse-vote-results">
              <div className="mp-vote-results-heading"><span className="mp-eyebrow">FICTIONAL STARTER TALLY</span><small>{voteTotal} example votes{savedVote ? " · includes your device choice" : ""}</small></div>
              {voteResults.map((option) => {
                const percent = Math.round(option.votes / voteTotal * 100);
                return <div className="mp-vote-result" key={option.id}>
                  <div><strong>{option.label}</strong><small>{option.votes} sample votes · {percent}%</small></div>
                  <div aria-label={`${percent}%`} className="mp-progress-track"><span style={{ width: `${percent}%` }} /></div>
                </div>;
              })}
              <p>Counts are fictional examples. Your saved choice is local to this browser and does not change another visitor’s tally.</p>
            </div>
          </div>
          <div className="mp-pulse-vote-footer">
            <span aria-live="polite" className="mp-pulse-notice" role="status">{notice || "Leaders make the final decision; a poll is one input, not a commitment."}</span>
            <MinistryAIQuickAction
              action="task-plan"
              label="Plan the leading idea with AI"
              prompt="Prepare a small, reviewable pilot plan for the leading community-priority option. These are fictional demo votes plus, at most, one choice saved on this browser. Do not describe this as a representative survey or claim that the community chose a winner. Include practical next steps and what church leaders should confirm."
              getContext={() => ({
                question: COMMUNITY_PRIORITY_POLL.question,
                leadingIdea: leadingPriority.label,
                illustrativeResults: voteResults.map(({ label, votes }) => ({ label, sampleVotes: votes })),
                dataLimit: "Fictional starter counts plus one optional vote stored only in this browser; not an aggregate community poll.",
              })}
            />
          </div>
        </section>
      </section>
    </div>
  );
}
