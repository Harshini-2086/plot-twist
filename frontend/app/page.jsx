"use client";
import { useCallback, useEffect, useState } from "react";
import { BookOpen, Check, ChevronLeft, CircleHelp, Clock3, FileText, Fingerprint, LayoutDashboard, Menu, Plus, RotateCcw, Search, Send, Sparkles, Trophy, Users, X, ZoomIn, ZoomOut } from "lucide-react";
import { Scene } from "@/components/Scene";
import { api, sceneObjects, demoMode } from "@/lib/api";
const nav = [{ id: "overview", label: "Overview", icon: LayoutDashboard }, { id: "scene", label: "Crime Scene", icon: Search }, { id: "suspects", label: "Suspects", icon: Users }, { id: "board", label: "Evidence Board", icon: Fingerprint }, { id: "notebook", label: "Notebook", icon: BookOpen }];
const formatTime = (n) => `${Math.floor(n / 60).toString().padStart(2, "0")}:${(n % 60).toString().padStart(2, "0")}`;
export default function Home() {
    const [game, setGame] = useState(null), [resume, setResume] = useState(null), [page, setPage] = useState("overview"), [loading, setLoading] = useState(true), [busy, setBusy] = useState(false), [error, setError] = useState(""), [selected, setSelected] = useState(null), [suspect, setSuspect] = useState("mara"), [questions, setQuestions] = useState([]), [answer, setAnswer] = useState(null), [hint, setHint] = useState(""), [accusing, setAccusing] = useState(false), [accused, setAccused] = useState({ suspect_id: "", motive_id: "", evidence_ids: [] }), [reveal, setReveal] = useState(null), [zoom, setZoom] = useState(1), [linkFrom, setLinkFrom] = useState(""), [mobileNav, setMobileNav] = useState(false), [email, setEmail] = useState(""), [password, setPassword] = useState(""), [signedIn, setSignedIn] = useState(false);
    const refresh = useCallback(async () => { const id = localStorage.getItem("plot-twist-session"); if (!id) {
        setLoading(false);
        return;
    } try {
        const current = await api(`/sessions/${id}`);
        setResume(current);
        setGame(previous => previous ? current : null);
        setError("");
    }
    catch (e) {
        setError(e.message);
    }
    finally {
        setLoading(false);
    } }, []);
    useEffect(() => { const timer = setTimeout(() => { setSignedIn(demoMode || !!localStorage.getItem("plot-twist-access-token")); void refresh(); }, 0); return () => clearTimeout(timer); }, [refresh]);
    useEffect(() => { if (!game)
        return; const t = setInterval(refresh, 10000); return () => clearInterval(t); }, [game, refresh]);
    async function authenticate(signup) { const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY; if (!url || !key) {
        setError("Supabase browser configuration is missing.");
        return;
    } setBusy(true); try {
        const res = await fetch(`${url}/auth/v1/${signup ? "signup" : "token?grant_type=password"}`, { method: "POST", headers: { "Content-Type": "application/json", apikey: key }, body: JSON.stringify({ email, password }) });
        const data = await res.json();
        if (!res.ok)
            throw new Error(data.msg || data.error_description || data.message || "Sign in failed");
        if (data.access_token) {
            localStorage.setItem("plot-twist-access-token", data.access_token);
            localStorage.setItem("plot-twist-refresh-token", data.refresh_token);
            setSignedIn(true);
            refresh();
        }
        else
            setError("Account created. Confirm your email, then sign in.");
    }
    catch (e) {
        setError(e.message);
    }
    finally {
        setBusy(false);
    } }
    const gameId = game?.id, discoveryKey = game?.discovery_ids.join(","), interviewKey = game?.interviews.join(",");
    useEffect(() => { if (!gameId || page !== "suspects")
        return; api(`/sessions/${gameId}/suspects/${suspect}/questions`).then(setQuestions).catch(e => setError(e.message)); }, [gameId, discoveryKey, interviewKey, page, suspect]);
    useEffect(() => { if (!game?.finished)
        return; api(`/sessions/${game.id}/reveal`).then(setReveal).catch(e => setError(e.message)); }, [game?.id, game?.finished]);
    async function start(mode) { setBusy(true); setError(""); try {
        const g = await api("/sessions", "POST", { mode });
        localStorage.setItem("plot-twist-session", g.id);
        setGame(g);
        setPage("overview");
    }
    catch (e) {
        setError(e.message);
    }
    finally {
        setBusy(false);
    } }
    async function inspect(id) { if (!game)
        return; setBusy(true); try {
        const r = await api(`/sessions/${game.id}/inspect`, "POST", { clue_id: id });
        setGame(r.session);
        setSelected(r.clue);
        setError("");
    }
    catch (e) {
        setError(e.message);
    }
    finally {
        setBusy(false);
    } }
    async function ask(id, text) { if (!game)
        return; setBusy(true); try {
        const r = await api(`/sessions/${game.id}/interview`, "POST", { suspect_id: suspect, question_id: id });
        setGame(r.session);
        setAnswer({ question: text, answer: r.answer, contradiction: r.contradiction });
    }
    catch (e) {
        setError(e.message);
    }
    finally {
        setBusy(false);
    } }
    async function getHint() { if (!game)
        return; setBusy(true); try {
        const r = await api(`/sessions/${game.id}/hint`, "POST");
        setGame(r.session);
        setHint(r.hint);
    }
    catch (e) {
        setError(e.message);
    }
    finally {
        setBusy(false);
    } }
    async function saveBoard(board) { if (!game)
        return; setGame({ ...game, board }); try {
        setGame(await api(`/sessions/${game.id}/board`, "PUT", board));
    }
    catch (e) {
        setError(e.message);
    } }
    async function submit() { if (!game)
        return; setBusy(true); try {
        const r = await api(`/sessions/${game.id}/accuse`, "POST", accused);
        setGame(r.session);
        setAccusing(false);
        setReveal(await api(`/sessions/${game.id}/reveal`));
        setPage("overview");
    }
    catch (e) {
        setError(e.message);
    }
    finally {
        setBusy(false);
    } }
    const clueCount = game?.discoveries.length || 0;
    if (loading)
        return <main className="load-screen"><Fingerprint size={32}/><p>Opening case file…</p></main>;
    if (!game)
        return <main className="landing"><div className="landing-glow"/><header className="landing-head"><span className="wordmark"><Fingerprint size={24}/> PLOT TWIST</span><span>AN INTERACTIVE MYSTERY</span></header><div className="landing-body"><div className="eyebrow"><span className="pulse"/> CASE FILE 001 · UNIVERSITY HACKATHON</div><h1>The trophy vanished.<br /><em>Every detail matters.</em></h1><p>Thirty minutes before the awards, the university’s hackathon trophy disappears from a locked display. Four suspects. One concealed route. A story that changes as you investigate.</p>{signedIn ? <div className="landing-actions">{resume && !resume.finished && <button className="primary" onClick={() => setGame(resume)}>Continue investigation <Search size={18}/></button>}<button className={resume ? "secondary" : "primary"} disabled={busy} onClick={() => start("timed")}>Start investigation</button><button className="secondary" disabled={busy} onClick={() => start("untimed")}>Play untimed</button></div> : <div className="auth-box"><label>Email<input type="email" value={email} onChange={e => setEmail(e.target.value)}/></label><label>Password<input type="password" value={password} onChange={e => setPassword(e.target.value)}/></label><div><button className="primary" disabled={busy || !email || !password} onClick={() => authenticate(false)}>Sign in</button><button className="secondary" disabled={busy || !email || !password} onClick={() => authenticate(true)}>Create account</button></div></div>}{error && <div className="alert">{error} <button onClick={() => setError("")}>Dismiss</button></div>}<div className="landing-facts"><span><Clock3 size={17}/> 20 minute challenge</span><span><Fingerprint size={17}/> 9 pieces of evidence</span><span><Users size={17}/> 4 suspects</span></div></div><div className="landing-art" aria-hidden="true"><div className="art-file"><span>CONFIDENTIAL</span><div className="art-trophy"><Trophy size={160} strokeWidth={1.2}/></div><p>THE VANISHED<br />LAUREATE</p><i>CASE № 001</i></div><div className="art-note">The front lock<br />was never opened.</div></div><footer>EXAMINE THE SCENE · QUESTION EVERYONE · CONNECT THE EVIDENCE</footer></main>;
    return <div className="app-shell"><aside className={`sidebar ${mobileNav ? "open" : ""}`}><div className="sidebar-top"><span className="wordmark"><Fingerprint size={24}/> PLOT TWIST</span><button className="mobile-close" onClick={() => setMobileNav(false)} aria-label="Close menu"><X size={20}/></button></div><div className="case-label">CASE FILE <span>001 / ACTIVE</span></div><nav aria-label="Investigation"><p>WORKSPACE</p>{nav.map(n => <button key={n.id} className={`nav-item ${page === n.id ? "active" : ""}`} onClick={() => { setPage(n.id); setMobileNav(false); }}><n.icon size={19}/>{n.label}{n.id === "notebook" && <b>{clueCount}</b>}</button>)}</nav><div className="sidebar-bottom"><div className="progress-head"><span>CASE PROGRESS</span><strong>{clueCount}/9 clues</strong></div><div className="progress"><span style={{ width: `${clueCount / 9 * 100}%` }}/></div><button className="hint-button" onClick={getHint} disabled={game.finished || game.hints_used >= 3 || busy}><CircleHelp size={18}/> Need a hint? <span>{3 - game.hints_used} left</span></button><p>Hints cost 5 points each.</p></div></aside><div className="main-area"><header className="topbar"><button className="menu-button" onClick={() => setMobileNav(true)} aria-label="Open menu"><Menu size={22}/></button><div><span className="top-kicker">THE VANISHED LAUREATE</span><h2>{nav.find(n => n.id === page)?.label}</h2></div><div className="top-actions"><div className="timer"><Clock3 size={18}/><span>{game.mode === "untimed" ? "UNTIMED" : game.overtime ? "OVERTIME" : formatTime(game.remaining_seconds || 0)}</span></div><button className="primary accuse-top" onClick={() => setAccusing(true)} disabled={game.finished}>Make accusation</button></div></header><main className="workspace">{error && <div className="alert" role="alert">{error}<button onClick={() => { setError(""); refresh(); }}>Retry / dismiss</button></div>}{hint && <div className="notice"><CircleHelp size={19}/><p><strong>Hint {game.hints_used}/3</strong><br />{hint}</p><button onClick={() => setHint("")} aria-label="Close hint"><X size={18}/></button></div>}{game.twist && <div className="twist-banner"><Sparkles size={20}/><div><strong>New evidence · Camera cache recovered</strong><span>The event room’s damaged camera buffer is now available. Inspect it in the crime scene.</span></div><button onClick={() => { setPage("scene"); setSelected(null); }}>View scene</button></div>}{game.finished && reveal && <section className="reveal"><span className="eyebrow">CASE CLOSED · FINAL REVEAL</span><h2>The truth was behind the display.</h2><p><strong>{reveal.culprit}</strong> moved the trophy. {reveal.motive}</p><div className="score"><strong>{game.result?.score}/100</strong><span>Culprit {game.result?.score_breakdown.culprit} · Motive {game.result?.score_breakdown.motive} · Evidence {game.result?.score_breakdown.evidence} · Hints {game.result?.score_breakdown.hint_penalty}</span></div><div className="timeline">{reveal.timeline.map(t => <div key={t.time}><b>{t.time}</b><span>{t.event}</span></div>)}</div><h3>Loose ends, explained</h3>{reveal.explanations.map(x => <p key={x} className="explanation"><Check size={16}/>{x}</p>)}</section>}
 {page === "overview" && <><div className="section-head"><div><span className="eyebrow">INVESTIGATION IN PROGRESS</span><h1>The Vanished Laureate</h1><p>Something disappeared from a locked display. Follow the details, not the rumors.</p></div><span className="case-stamp">CASE № 001<br />OPEN</span></div><div className="overview-grid"><section className="scene-panel"><div className="panel-heading"><div><span className="eyebrow">01 / CRIME SCENE</span><h3>The event room</h3></div><button className="text-button" onClick={() => setPage("scene")}>Explore scene <ChevronLeft size={16}/></button></div><Scene found={game.discovery_ids} twist={game.twist} onInspect={inspect}/><div className="scene-foot"><span><span className="pulse"/> ACTIVE SCENE</span><span>Click the marked objects to inspect</span></div></section><div className="overview-side"><section className="brief panel"><span className="eyebrow">CASE BRIEFING</span><h3>Gone in thirty minutes.</h3><p>At 18:30, the trophy stood in its display. By 19:00, it was missing. The glass door was still locked.</p><div className="brief-rule"/><p><strong>Your objective</strong><br />Find the route, test each alibi, and make an accusation supported by evidence.</p></section><section className="discoveries panel"><div className="panel-heading"><div><span className="eyebrow">YOUR NOTEBOOK</span><h3>Latest discoveries</h3></div><span>{clueCount}/9</span></div>{game.discoveries.length ? game.discoveries.slice(-3).reverse().map(c => <button key={c.id} onClick={() => setSelected(c)}><span>{c.icon}</span><div><strong>{c.title}</strong><small>{c.place}</small></div><ChevronLeft size={15}/></button>) : <p className="empty">No clues yet. Start by inspecting the room.</p>}</section></div></div><div className="panel-heading suspects-heading"><div><span className="eyebrow">02 / PERSONS OF INTEREST</span><h3>Four people. Four stories.</h3></div><button className="text-button" onClick={() => setPage("suspects")}>Interview suspects <ChevronLeft size={16}/></button></div><div className="suspect-grid">{game.suspects.map((s, i) => <button className="suspect-card" key={s.id} onClick={() => { setSuspect(s.id); setPage("suspects"); }}><span className={`avatar avatar-${i}`}>{s.avatar}</span><span><strong>{s.name}</strong><small>{s.role}</small></span><ChevronLeft size={17}/></button>)}</div></>}
 {page === "scene" && <><div className="section-head"><div><span className="eyebrow">LOOK CLOSER</span><h1>Crime scene</h1><p>Inspect every marked object. The scene remembers what you find.</p></div></div><Scene found={game.discovery_ids} twist={game.twist} onInspect={inspect}/><section className="panel object-list"><div className="panel-heading"><div><span className="eyebrow">ACCESSIBLE OBJECT LIST</span><h3>Inspectable objects</h3></div></div><div>{sceneObjects.filter(o => o.id !== "camera" || game.twist).map(o => <button key={o.id} onClick={() => inspect(o.id)}><span>{game.discovery_ids.includes(o.id) ? <Check size={17}/> : <Plus size={17}/>}</span>{o.label}<small>{game.discovery_ids.includes(o.id) ? "Discovered" : "Unexplored"}</small></button>)}</div></section></>}
 {page === "suspects" && <><div className="section-head"><div><span className="eyebrow">INTERVIEW ROOM</span><h1>Question the suspects</h1><p>New evidence can unlock sharper questions.</p></div></div><div className="interview-layout"><div className="suspect-list">{game.suspects.map((s, i) => <button key={s.id} className={suspect === s.id ? "selected" : ""} onClick={() => { setSuspect(s.id); setAnswer(null); }}><span className={`avatar avatar-${i}`}>{s.avatar}</span><span><strong>{s.name}</strong><small>{s.role}</small></span></button>)}</div><section className="interview-panel panel"><div className="interview-header"><span className={`avatar avatar-${game.suspects.findIndex(s => s.id === suspect)}`}>{game.suspects.find(s => s.id === suspect)?.avatar}</span><div><span className="eyebrow">PERSON OF INTEREST</span><h2>{game.suspects.find(s => s.id === suspect)?.name}</h2><p>{game.suspects.find(s => s.id === suspect)?.personality}</p></div></div><div className="alibi"><strong>STATED ALIBI</strong><p>{game.suspects.find(s => s.id === suspect)?.alibi}</p></div><h3>Ask a question</h3><div className="question-list">{questions.map(q => <button key={q.id} disabled={busy} onClick={() => ask(q.id, q.text)}><span>{q.text}</span>{q.new ? <b>NEW</b> : q.asked ? <Check size={16}/> : <ChevronLeft size={16}/>}</button>)}</div>{answer && <div className="dialogue"><span className="eyebrow">RECORDED STATEMENT</span><strong>{answer.question}</strong><p>“{answer.answer}”</p>{answer.contradiction && <div className="contradiction">⚠ Contradiction · {answer.contradiction}</div>}</div>}</section></div></>}
 {page === "board" && <><div className="section-head"><div><span className="eyebrow">CONNECT THE DOTS</span><h1>Evidence board</h1><p>Drag discovered clues, add notes, and connect your theories. Connections are your own, unverified ideas.</p></div></div><div className="board-toolbar"><button onClick={() => setZoom(Math.min(1.5, zoom + .1))} aria-label="Zoom in"><ZoomIn size={18}/></button><span>{Math.round(zoom * 100)}%</span><button onClick={() => setZoom(Math.max(.7, zoom - .1))} aria-label="Zoom out"><ZoomOut size={18}/></button><button onClick={() => setZoom(1)}><RotateCcw size={17}/> Reset view</button><button onClick={() => saveBoard({ ...game.board, notes: [...game.board.notes, { id: crypto.randomUUID(), text: "New theory", x: 20 + game.board.notes.length * 15, y: 20 + game.board.notes.length * 12 }] })}><Plus size={17}/> Add note</button></div><div className="board-canvas" style={{ minHeight: 500 }}><div className="board-inner" style={{ transform: `scale(${zoom})`, transformOrigin: "top left" }}><svg className="board-lines" aria-hidden="true">{game.board.connections.map((c, i) => { const a = game.board.positions[c.from] || [15 + game.discovery_ids.indexOf(c.from) % 4 * 23, 20 + Math.floor(game.discovery_ids.indexOf(c.from) / 4) * 36]; const b = game.board.positions[c.to] || [15 + game.discovery_ids.indexOf(c.to) % 4 * 23, 20 + Math.floor(game.discovery_ids.indexOf(c.to) / 4) * 36]; return <line key={i} x1={`${a[0] + 8}%`} y1={`${a[1] + 8}%`} x2={`${b[0] + 8}%`} y2={`${b[1] + 8}%`} stroke="#c9ada7" strokeWidth="2"/>; })}</svg>{game.discoveries.map((c, i) => { const pos = game.board.positions[c.id] || [5 + i % 4 * 23, 12 + Math.floor(i / 4) * 32]; return <div className="board-card" key={c.id} style={{ left: `${pos[0]}%`, top: `${pos[1]}%` }} draggable onDragEnd={e => { const box = e.currentTarget.parentElement?.getBoundingClientRect(); if (!box)
        return; saveBoard({ ...game.board, positions: { ...game.board.positions, [c.id]: [Math.max(0, Math.min(78, (e.clientX - box.left) / box.width * 100)), Math.max(0, Math.min(80, (e.clientY - box.top) / box.height * 100))] } }); }}><span>{c.place}</span><strong>{c.title}</strong><p>{c.summary}</p><div><button onClick={() => setSelected(c)}>Read</button><button onClick={() => { if (!linkFrom)
        setLinkFrom(c.id);
    else if (linkFrom !== c.id) {
        saveBoard({ ...game.board, connections: [...game.board.connections, { from: linkFrom, to: c.id }] });
        setLinkFrom("");
    } }}>{linkFrom === c.id ? "Select another" : "Connect"}</button></div></div>; })}{game.board.notes.map(n => <div className="sticky" key={n.id} style={{ left: `${n.x}%`, top: `${n.y}%` }}><textarea aria-label="Theory note" value={n.text} onChange={e => setGame({ ...game, board: { ...game.board, notes: game.board.notes.map(x => x.id === n.id ? { ...x, text: e.target.value } : x) } })} onBlur={() => saveBoard(game.board)}/><button aria-label="Delete note" onClick={() => saveBoard({ ...game.board, notes: game.board.notes.filter(x => x.id !== n.id) })}><X size={14}/></button></div>)}</div>{!clueCount && <p className="board-empty">Discover clues in the crime scene to pin them here.</p>}</div><section className="panel board-list"><span className="eyebrow">ACCESSIBLE LIST VIEW</span><h3>Evidence and player theories</h3>{game.discoveries.map(c => <button key={c.id} onClick={() => setSelected(c)}><FileText size={17}/>{c.title}</button>)}{game.board.connections.map((c, i) => <p key={i}>? Unverified connection: {game.discoveries.find(x => x.id === c.from)?.title} ↔ {game.discoveries.find(x => x.id === c.to)?.title}</p>)}</section></>}
 {page === "notebook" && <><div className="section-head"><div><span className="eyebrow">FIELD NOTES</span><h1>Evidence notebook</h1><p>Every clue you have confirmed, in one place.</p></div></div><div className="notebook-grid">{game.discoveries.map(c => <button className="evidence-card" key={c.id} onClick={() => setSelected(c)}><span className="evidence-icon">{c.icon}</span><small>{c.place.toUpperCase()} · CONFIRMED</small><strong>{c.title}</strong><p>{c.summary}</p><span className="read-more">Read evidence <ChevronLeft size={15}/></span></button>)}{!clueCount && <div className="panel empty">Your notebook is empty. Inspect the event room to collect evidence.</div>}</div></>}
 </main></div>{selected && <div className="overlay" onClick={() => setSelected(null)}><section className="drawer" role="dialog" aria-modal="true" aria-labelledby="clue-title" onClick={e => e.stopPropagation()}><button className="close" onClick={() => setSelected(null)} aria-label="Close evidence"><X size={21}/></button><span className="eyebrow">EVIDENCE FILE · {selected.place.toUpperCase()}</span><div className="drawer-icon">{selected.icon}</div><h2 id="clue-title">{selected.title}</h2><span className="confirmed"><Check size={16}/> Confirmed discovery</span><p>{selected.detail}</p><div className="drawer-foot"><button className="secondary" onClick={() => { setSelected(null); setPage("notebook"); }}>Open notebook</button><button className="primary" onClick={() => setSelected(null)}>Continue investigating</button></div></section></div>}{accusing && <div className="overlay" onClick={() => setAccusing(false)}><section className="accuse-modal panel" role="dialog" aria-modal="true" aria-labelledby="accuse-title" onClick={e => e.stopPropagation()}><button className="close" onClick={() => setAccusing(false)} aria-label="Close accusation"><X size={20}/></button><span className="eyebrow">FINAL ACCUSATION</span><h2 id="accuse-title">Make your case.</h2><p>Select a suspect, motive, and the evidence that supports your theory. This submits your final answer.</p><label>WHO MOVED THE TROPHY?<select value={accused.suspect_id} onChange={e => setAccused({ ...accused, suspect_id: e.target.value })}><option value="">Select a suspect</option>{game.suspects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label><label>WHY?<select value={accused.motive_id} onChange={e => setAccused({ ...accused, motive_id: e.target.value })}><option value="">Select a motive</option>{game.motives.map(m => <option key={m.id} value={m.id}>{m.label}</option>)}</select></label><fieldset><legend>SUPPORTING EVIDENCE</legend><div className="evidence-options">{game.discoveries.map(c => <label key={c.id}><input type="checkbox" checked={accused.evidence_ids.includes(c.id)} onChange={e => setAccused({ ...accused, evidence_ids: e.target.checked ? [...accused.evidence_ids, c.id] : accused.evidence_ids.filter(x => x !== c.id) })}/>{c.title}</label>)}</div></fieldset><p className="score-note">Score: culprit 40, motive 20, strong evidence up to 40. Each hint costs 5.</p><button className="primary submit" disabled={busy || !accused.suspect_id || !accused.motive_id} onClick={submit}>Submit accusation <Send size={17}/></button></section></div>}</div>;
}
