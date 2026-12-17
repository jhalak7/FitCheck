import { useEffect, useState } from "react";
import "./App.css";

const QUEST_STORAGE_KEY = "step-circle-custom-quests-v2";
const DAYS = ["D1", "D2", "D3", "D4", "D5", "D6", "D7"];
const XP_PER_COMPLETED_DAY = 100;
const XP_PER_STREAK_DAY = 10;
const PERFECT_WEEK_BONUS = 100;
const FIRST_LEVEL_COST = 100;
const LEVEL_COST_GROWTH = 1.25;

const WEEK_RECORDS = [
  {
    number: 1,
    start: "2026-10-06",
    days: {
      Naruto: [true, false, true, true, false, false, true],
      Kakashi: [true, true, true, false, true, true, true],
      Sasuke: [true, true, true, true, true, true, true],
    },
  },
  {
    number: 2,
    start: "2026-10-13",
    days: {
      Naruto: [true, true, true, true, true, true, true],
      Kakashi: [true, true, true, true, true, true, true],
      Itachi: [true, true, true, true, true, true, true],
      Sasuke: [true, true, true, true, true, true, true],
      Sakura: [true, true, true, true, true, true, true],
    },
  },
  {
    number: 3,
    start: "2026-10-20",
    days: {
      Naruto: [true, false, true, false, true, true, true],
      Kakashi: [true, true, true, true, true, true, true],
      Itachi: [true, true, true, true, true, true, true],
      Sasuke: [true, true, true, true, true, true, true],
      Sakura: [true, true, true, true, true, false, true],
    },
  },
  {
    number: 4,
    start: "2026-10-27",
    days: {
      Naruto: [true, true, true, true, false, true, true],
      Kakashi: [true, true, true, true, true, true, true],
      Itachi: [true, true, true, true, true, true, true],
      Sasuke: [true, true, true, true, true, true, true],
      Gaara: [true, true, true, false, true, false, false],
      Shikamaru: [true, true, true, true, true, true, true],
    },
  },
  {
    number: 5,
    start: "2026-11-03",
    days: {
      Naruto: [false, true, true, true, true, true, false],
      Shikamaru: [true, true, true, true, true, false, true],
      Itachi: [true, true, true, true, true, true, true],
      Sasuke: [true, true, false, true, true, true, true],
    },
  },
  {
    number: 6,
    start: "2026-11-10",
    days: {
      Sasuke: [true, true, true, true, true, true, true],
      Shikamaru: [true, true, true, true, true, false, true],
      Itachi: [true, true, true, true, true, true, true],
    },
  },
];

const MEMBER_NAMES = [...new Set(WEEK_RECORDS.flatMap((week) => Object.keys(week.days)))];
const AVATAR_COLORS = ["violet", "rose", "blue", "amber", "green"];

const NAV_ITEMS = [
  { id: "overview", label: "Overview", glyph: "◫" },
  { id: "leaderboard", label: "Leaderboard", glyph: "♜" },
  { id: "history", label: "Week history", glyph: "◷" },
  { id: "members", label: "Members", glyph: "◉" },
  { id: "quests", label: "Quest board", glyph: "✦" },
];

function getMisses(days) {
  return days.filter((complete) => !complete).length;
}

function getFine(misses) {
  return misses === 0 ? 0 : 300 + (misses - 1) * 100;
}

function getXpForDays(days) {
  let streak = 0;
  let streakBonus = 0;
  const completedDays = days.filter(Boolean).length;

  days.forEach((complete) => {
    if (complete) {
      streak += 1;
      if (streak > 1) streakBonus += XP_PER_STREAK_DAY;
    } else {
      streak = 0;
    }
  });

  const perfectWeekBonus =
    days.length === DAYS.length && completedDays === DAYS.length
      ? PERFECT_WEEK_BONUS
      : 0;
  return {
    dayXp: completedDays * XP_PER_COMPLETED_DAY,
    streakBonus,
    perfectWeekBonus,
    total: completedDays * XP_PER_COMPLETED_DAY + streakBonus + perfectWeekBonus,
  };
}

function getLevelStats(xp) {
  let level = 1;
  let xpAtLevelStart = 0;
  let nextLevelCost = FIRST_LEVEL_COST;

  while (xp >= xpAtLevelStart + nextLevelCost) {
    xpAtLevelStart += nextLevelCost;
    level += 1;
    nextLevelCost = Math.round(FIRST_LEVEL_COST * LEVEL_COST_GROWTH ** (level - 1));
  }

  return {
    level,
    xpIntoLevel: xp - xpAtLevelStart,
    nextLevelCost,
  };
}

function getWeekMembers(week) {
  return Object.entries(week.days).map(([name, days]) => {
    const completed = days.filter(Boolean).length;
    const misses = getMisses(days);
    const xp = getXpForDays(days);
    return {
      name,
      days,
      completed,
      misses,
      fine: getFine(misses),
      cleared: completed === DAYS.length,
      xp,
    };
  });
}

function getWeekSummary(week) {
  const members = getWeekMembers(week);
  const clearers = members.filter((member) => member.cleared).length;
  const fineDue = members.reduce((sum, member) => sum + member.fine, 0);
  return {
    members,
    participants: members.length,
    completedDays: members.reduce((sum, member) => sum + member.completed, 0),
    totalDays: members.length * DAYS.length,
    totalXp: members.reduce((sum, member) => sum + member.xp.total, 0),
    clearers,
    fineDue,
    sharePerClearer: clearers > 0 ? fineDue / clearers : 0,
  };
}

function getAllTimeStats(name, quests) {
  const appearances = WEEK_RECORDS.flatMap((week) => {
    const days = week.days[name];
    return days ? [{ days }] : [];
  });
  const completedDays = appearances.reduce(
    (sum, entry) => sum + entry.days.filter(Boolean).length,
    0,
  );
  const missedDays = appearances.reduce(
    (sum, entry) => sum + getMisses(entry.days),
    0,
  );
  const challengeXp = appearances.reduce(
    (sum, entry) => sum + getXpForDays(entry.days).total,
    0,
  );
  const questXp = quests.reduce(
    (sum, quest) => sum + (quest.completedBy?.includes(name) ? quest.reward : 0),
    0,
  );
  const xp = challengeXp + questXp;

  return {
    name,
    weeks: appearances.length,
    completedDays,
    missedDays,
    clears: appearances.filter((entry) => entry.days.every(Boolean)).length,
    fineDue: appearances.reduce((sum, entry) => sum + getFine(getMisses(entry.days)), 0),
    challengeXp,
    questXp,
    xp,
    ...getLevelStats(xp),
  };
}

function parseWeekDate(week, offset = 0) {
  const date = new Date(`${week.start}T12:00:00`);
  date.setDate(date.getDate() + offset);
  return date;
}

function formatWeekRange(week) {
  const start = parseWeekDate(week);
  const end = parseWeekDate(week, 6);
  const month = new Intl.DateTimeFormat("en", { month: "short" });
  const sameMonth = start.getMonth() === end.getMonth();
  const startLabel = `${month.format(start)} ${start.getDate()}`;
  const endLabel = sameMonth
    ? `${end.getDate()}`
    : `${month.format(end)} ${end.getDate()}`;
  return `${startLabel}–${endLabel}, ${end.getFullYear()}`;
}

function formatMoney(amount) {
  const decimals = Number.isInteger(amount) ? 0 : 2;
  return `₹${amount.toLocaleString("en-IN", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: 2,
  })}`;
}

function getWeekLabel(week) {
  return `Week ${week.number}`;
}

function Avatar({ name }) {
  const colorIndex = MEMBER_NAMES.indexOf(name) % AVATAR_COLORS.length;
  const initials = name.slice(0, 2).toUpperCase();
  return (
    <span className={`avatar avatar-${AVATAR_COLORS[colorIndex]}`} aria-hidden="true">
      {initials}
    </span>
  );
}

function SectionHeading({ eyebrow, title, action }) {
  return (
    <div className="section-heading">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h2>{title}</h2>
      </div>
      {action}
    </div>
  );
}

function App() {
  const [page, setPage] = useState("overview");
  const [selectedWeekNumber, setSelectedWeekNumber] = useState(6);
  const [leaderboardMode, setLeaderboardMode] = useState("all");
  const [quests, setQuests] = useState(() => {
    const saved = window.localStorage.getItem(QUEST_STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  });
  const [questName, setQuestName] = useState("");
  const [questDescription, setQuestDescription] = useState("");
  const [questReward, setQuestReward] = useState("");
  const [questNotice, setQuestNotice] = useState("");
  const [questMemberSelections, setQuestMemberSelections] = useState({});

  useEffect(() => {
    window.localStorage.setItem(QUEST_STORAGE_KEY, JSON.stringify(quests));
  }, [quests]);

  const selectedWeek =
    WEEK_RECORDS.find((week) => week.number === selectedWeekNumber) ??
    WEEK_RECORDS[WEEK_RECORDS.length - 1];
  const selectedSummary = getWeekSummary(selectedWeek);
  const allTimeRanks = MEMBER_NAMES
    .map((name) => getAllTimeStats(name, quests))
    .sort((a, b) => b.xp - a.xp || b.completedDays - a.completedDays);
  const allTimeCompleted = allTimeRanks.reduce((sum, member) => sum + member.completedDays, 0);
  const allTimeDays = allTimeRanks.reduce((sum, member) => sum + member.weeks * DAYS.length, 0);
  const allTimeFineDue = allTimeRanks.reduce((sum, member) => sum + member.fineDue, 0);
  const allTimeXp = allTimeRanks.reduce((sum, member) => sum + member.xp, 0);
  const weekOptions = [...WEEK_RECORDS].reverse();

  function addQuest(event) {
    event.preventDefault();
    const name = questName.trim();
    const reward = Number(questReward);
    if (!name || !Number.isFinite(reward) || reward <= 0) return;

    setQuests((previous) => [
      ...previous,
      {
        id: `quest-${Date.now()}`,
        name,
        description: questDescription.trim(),
        reward,
        completedBy: [],
      },
    ]);
    setQuestName("");
    setQuestDescription("");
    setQuestReward("");
    setQuestNotice(`“${name}” added to the quest board.`);
    window.setTimeout(() => setQuestNotice(""), 3200);
  }

  function completeQuest(questId) {
    const quest = quests.find((item) => item.id === questId);
    const memberName = questMemberSelections[questId];
    if (!quest || !memberName || quest.completedBy?.includes(memberName)) return;

    setQuests((previous) => previous.map((item) =>
      item.id === questId
        ? { ...item, completedBy: [...(item.completedBy ?? []), memberName] }
        : item,
    ));
    setQuestNotice(`${memberName} completed “${quest.name}” and earned ${quest.reward} XP.`);
    window.setTimeout(() => setQuestNotice(""), 3200);
  }

  function renderAttendanceTable(week) {
    const summary = getWeekSummary(week);
    return (
      <>
        <div className="table-scroll">
          <table className="roster-table attendance-table">
            <thead>
              <tr>
                <th>PARTICIPANT</th>
                {DAYS.map((day) => <th className="day-column" key={day}>{day}</th>)}
                <th>DONE</th>
                <th>MISSED</th>
                <th>FINE DUE</th>
                <th>XP EARNED</th>
              </tr>
            </thead>
            <tbody>
              {summary.members.map((member) => (
                <tr key={member.name}>
                  <td>
                    <div className="table-member">
                      <Avatar name={member.name} />
                      <span><strong>{member.name}</strong></span>
                    </div>
                  </td>
                  {member.days.map((complete, index) => (
                    <td className="day-result" key={`${member.name}-${DAYS[index]}`}>
                      <span
                        className={`attendance-mark ${complete ? "attendance-yes" : "attendance-no"}`}
                        aria-label={`${member.name}, ${DAYS[index]}: ${complete ? "completed" : "missed"}`}
                      >
                        {complete ? "✓" : "×"}
                      </span>
                    </td>
                  ))}
                  <td className="table-xp">{member.completed}/7</td>
                  <td>{member.misses}</td>
                  <td className={member.fine ? "fine-amount" : "fine-none"}>
                    {member.fine ? formatMoney(member.fine) : "—"}
                  </td>
                  <td
                    className="table-xp"
                    title={`${member.xp.dayXp} day XP + ${member.xp.streakBonus} streak XP + ${member.xp.perfectWeekBonus} perfect-week XP`}
                  >
                    +{member.xp.total} XP
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="roster-footer">
          <span>{summary.clearers} perfect week{summary.clearers === 1 ? "" : "s"} · {summary.totalXp.toLocaleString()} XP awarded</span>
          <span>Potential share per perfect-week finisher, if collected: {formatMoney(summary.sharePerClearer)}</span>
        </div>
      </>
    );
  }

  function renderOverview() {
    const topMembers = allTimeRanks.slice(0, 4);
    return (
      <>
        <section className="record-hero">
          <div className="hero-copy">
            <div className="hero-kicker"><span className="live-dot" /> YOUR REPORTED ACTIVITY</div>
            <div className="hero-identity">
              <span className="record-mark">10K</span>
              <div>
                <p className="hero-greeting">TUESDAY–MONDAY CHALLENGE</p>
                <h2>{getWeekLabel(selectedWeek)} · {formatWeekRange(selectedWeek)}</h2>
                <div className="class-tag">100 XP per day · streaks reset each Tuesday</div>
              </div>
            </div>
            <div className="record-progress">
              <span>{selectedSummary.completedDays} / {selectedSummary.totalDays} days · {selectedSummary.totalXp.toLocaleString()} XP earned</span>
              <div className="xp-track">
                <span style={{ width: `${(selectedSummary.completedDays / selectedSummary.totalDays) * 100}%` }} />
              </div>
            </div>
          </div>
          <div className="hero-divider" />
          <div className="hero-level">
            <span className="level-caption">PERFECT WEEKS</span>
            <div className="level-emblem"><span>{selectedSummary.clearers}</span></div>
            <span className="level-rank">OF {selectedSummary.participants} PARTICIPANTS</span>
          </div>
        </section>

        <div className="stats-grid">
          <div className="stat-card">
            <span className="stat-symbol symbol-violet">◉</span>
            <div><span className="stat-label">PARTICIPANTS · {getWeekLabel(selectedWeek).toUpperCase()}</span><strong>{selectedSummary.participants}</strong></div>
          </div>
          <div className="stat-card">
            <span className="stat-symbol symbol-green">✓</span>
            <div><span className="stat-label">STEP DAYS COMPLETED</span><strong>{selectedSummary.completedDays}<small> / {selectedSummary.totalDays}</small></strong></div>
          </div>
          <div className="stat-card">
            <span className="stat-symbol symbol-amber">✦</span>
            <div><span className="stat-label">PERFECT WEEKS</span><strong>{selectedSummary.clearers}</strong></div>
          </div>
          <div className="stat-card">
            <span className="stat-symbol symbol-rose">XP</span>
            <div><span className="stat-label">XP EARNED · {getWeekLabel(selectedWeek).toUpperCase()}</span><strong>{selectedSummary.totalXp.toLocaleString()}<small> XP</small></strong></div>
          </div>
        </div>

        <div className="content-grid overview-grid">
          <section className="panel challenge-panel">
            <SectionHeading
              eyebrow="WEEKLY ATTENDANCE"
              title={`${getWeekLabel(selectedWeek)} · ${formatWeekRange(selectedWeek)}`}
              action={<span className="challenge-badge">{selectedSummary.participants} PARTICIPANTS</span>}
            />
            <p className="panel-description">
              Each check and miss below is transcribed from the attendance you provided.
            </p>
            {renderAttendanceTable(selectedWeek)}
            <div className="calculation-note">
              Fine calculation: ₹300 for the first missed day, then ₹100 for each additional missed day.
              Payouts assume all fines due are collected.
            </div>
          </section>

          <section className="panel leaderboard-panel">
            <SectionHeading
              eyebrow="ALL SIX RECORDED WEEKS"
              title="All-time leaderboard"
              action={<button className="text-button" onClick={() => setPage("leaderboard")}>View all <span>→</span></button>}
            />
            <p className="panel-description">Ranked by earned XP from completed days, streaks, and perfect weeks.</p>
            <div className="leader-list">
              {topMembers.map((member, index) => (
                <div className="leader-row" key={member.name}>
                  <span className={`leader-place ${index < 3 ? `place-${index + 1}` : ""}`}>
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <Avatar name={member.name} />
                  <div className="leader-name">
                    <strong>{member.name}</strong>
                    <span>Level {member.level} · {member.clears} perfect week{member.clears === 1 ? "" : "s"}</span>
                  </div>
                  <span className="leader-xp">{member.xp.toLocaleString()}<small> XP</small></span>
                </div>
              ))}
            </div>
            <div className="panel-note"><span>ⓘ</span> A day earns 100 XP; streak days earn +10 XP each from day 2; a perfect week adds 100 XP.</div>
          </section>
        </div>

        <section className="panel roster-panel">
          <SectionHeading
            eyebrow="SEASON TOTALS"
            title="Across all supplied weeks"
            action={<button className="text-button" onClick={() => setPage("members")}>Member details <span>→</span></button>}
          />
          <div className="season-summary">
            <div><span>REPORTED STEP DAYS</span><strong>{allTimeCompleted}<small> / {allTimeDays}</small></strong></div>
            <div><span>CALCULATED FINES DUE</span><strong>{formatMoney(allTimeFineDue)}</strong></div>
            <div><span>TOTAL XP AWARDED</span><strong>{allTimeXp.toLocaleString()}</strong></div>
            <div><span>UNIQUE PARTICIPANTS</span><strong>{MEMBER_NAMES.length}</strong></div>
          </div>
          <div className="roster-footer">
            <span>Collection/payment status has not been provided.</span>
            <button className="text-button" onClick={() => setPage("history")}>Review every week <span>→</span></button>
          </div>
        </section>

        <section className="side-quest-section">
          <SectionHeading
            eyebrow="BONUS CHALLENGES"
            title="Side quests"
            action={<button className="text-button" onClick={() => setPage("quests")}>Quest board <span>→</span></button>}
          />
          {quests.length === 0 ? (
            <div className="empty-quest-card">
              <span className="quest-icon">✦</span>
              <div><strong>No side quests have been added.</strong><small>Add a quest and its agreed XP reward whenever you’re ready.</small></div>
            </div>
          ) : (
            <div className="side-quest-grid">
              {quests.slice(0, 3).map((quest) => (
                <article className="side-quest-card" key={quest.id}>
                  <span className="quest-icon">✦</span>
                  <div className="side-quest-info">
                    <span>SIDE QUEST</span>
                    <strong>{quest.name}</strong>
                    <small>{quest.completedBy?.length ?? 0}/{MEMBER_NAMES.length} members · {quest.description || "No details added."}</small>
                  </div>
                  <span className="quest-reward">{quest.reward}<small>XP</small></span>
                </article>
              ))}
            </div>
          )}
        </section>
      </>
    );
  }

  function renderLeaderboard() {
    const rows = leaderboardMode === "all"
      ? allTimeRanks.map((member) => ({ ...member, xpTotal: member.xp }))
      : getWeekSummary(selectedWeek).members
        .map((member) => ({
          ...member,
          completedDays: member.completed,
          xpTotal: member.xp.total,
          clears: Number(member.cleared),
        }))
        .sort((a, b) => b.xpTotal - a.xpTotal);

    return (
      <section className="panel full-panel">
        <SectionHeading
          eyebrow="ALL SIX RECORDED WEEKS"
          title="Leaderboard"
          action={<span className="challenge-badge">{leaderboardMode === "all" ? "ALL RECORDED WEEKS" : getWeekLabel(selectedWeek).toUpperCase()}</span>}
        />
        <p className="panel-description">
          {leaderboardMode === "all"
            ? "All-time ranking uses earned XP from completed days, streaks, perfect weeks, and completed side quests."
            : `XP earned during ${getWeekLabel(selectedWeek)} · ${formatWeekRange(selectedWeek)}.`}
        </p>
        <div className="segmented-control" role="group" aria-label="Leaderboard period">
          <button className={leaderboardMode === "all" ? "selected" : ""} onClick={() => setLeaderboardMode("all")}>All time</button>
          <button className={leaderboardMode === "week" ? "selected" : ""} onClick={() => setLeaderboardMode("week")}>Selected week</button>
        </div>
        <div className="leaderboard-full-list">
          {rows.map((member, index) => {
            const level = getLevelStats(member.xpTotal);
            return (
              <div className="leaderboard-full-row" key={member.name}>
                <span className={`leader-place ${index < 3 ? `place-${index + 1}` : ""}`}>
                  {String(index + 1).padStart(2, "0")}
                </span>
                <Avatar name={member.name} />
                <div className="full-player">
                  <strong>{member.name}</strong>
                  <span>
                    Level {level.level} · {member.completedDays} 10K days · {member.clears} perfect week{member.clears === 1 ? "" : "s"}
                  </span>
                </div>
                <div className="full-progress">
                  <div className="mini-track">
                    <i style={{ width: `${(level.xpIntoLevel / level.nextLevelCost) * 100}%` }} />
                  </div>
                  <span>{level.xpIntoLevel} / {level.nextLevelCost} XP to Level {level.level + 1}</span>
                </div>
                <strong className="full-score">{member.xpTotal.toLocaleString()} <small>XP</small></strong>
              </div>
            );
          })}
        </div>
        <div className="reward-callout">
          <span className="reward-icon">₹</span>
          <div>
            <strong>{getWeekLabel(selectedWeek)} XP · {getWeekSummary(selectedWeek).totalXp.toLocaleString()} earned</strong>
            <small>
              100 XP per day · +10 XP for each consecutive day after the first · +100 XP for a perfect week.
            </small>
          </div>
        </div>
      </section>
    );
  }

  function renderHistory() {
    return (
      <section className="panel full-panel">
        <SectionHeading
          eyebrow="IMPORTED ATTENDANCE"
          title="Week history"
          action={<span className="quest-count">{WEEK_RECORDS.length} WEEKS</span>}
        />
        <p className="panel-description">The records begin Tuesday, October 6, 2026. No weeks beyond the data you shared are added.</p>
        <div className="history-list">
          {[...WEEK_RECORDS].reverse().map((week) => {
            const summary = getWeekSummary(week);
            return (
              <button
                className={`history-card ${week.number === selectedWeek.number ? "history-selected" : ""}`}
                key={week.number}
                onClick={() => {
                  setSelectedWeekNumber(week.number);
                  setPage("overview");
                }}
              >
                <div className="history-date">
                  <span>{getWeekLabel(week).toUpperCase()}</span>
                  <strong>{formatWeekRange(week)}</strong>
                  <small>Tuesday – Monday</small>
                </div>
                <div className="history-stat"><span>PARTICIPANTS</span><strong>{summary.participants}</strong></div>
                <div className="history-stat"><span>STEP DAYS</span><strong>{summary.completedDays}<small> / {summary.totalDays}</small></strong></div>
                <div className="history-stat"><span>PERFECT WEEKS</span><strong>{summary.clearers}</strong></div>
                <div className="history-stat history-pot"><span>FINES DUE</span><strong>{formatMoney(summary.fineDue)}</strong></div>
                <span className="history-arrow">→</span>
              </button>
            );
          })}
        </div>
        <div className="history-note"><span>ⓘ</span> Fines are calculated from misses. Whether fines were paid or collected was not included in the records.</div>
      </section>
    );
  }

  function renderMembers() {
    return (
      <section className="panel full-panel">
        <SectionHeading
          eyebrow="PARTICIPANT ROSTER"
          title="Members across weeks"
          action={<span className="quest-count">{MEMBER_NAMES.length} MEMBERS</span>}
        />
        <p className="panel-description">A dash means the person was not listed as a participant for that week.</p>
        <div className="table-scroll">
          <table className="roster-table member-matrix">
            <thead>
              <tr>
                <th>MEMBER</th>
                {WEEK_RECORDS.map((week) => (
                  <th key={week.number}>{`W${week.number}`}</th>
                ))}
                <th>10K DAYS</th>
                <th>PERFECT WEEKS</th>
                <th>XP</th>
                <th>LEVEL</th>
                <th>FINES DUE</th>
              </tr>
            </thead>
            <tbody>
              {allTimeRanks.map((member) => (
                <tr key={member.name}>
                  <td>
                    <div className="table-member"><Avatar name={member.name} /><span><strong>{member.name}</strong></span></div>
                  </td>
                  {WEEK_RECORDS.map((week) => {
                    const days = week.days[member.name];
                    return (
                      <td className="matrix-cell" key={`${member.name}-${week.number}`}>
                        {days ? `${days.filter(Boolean).length}/7` : "—"}
                      </td>
                    );
                  })}
                  <td className="table-xp">{member.completedDays}</td>
                  <td>{member.clears}</td>
                  <td className="table-xp">{member.xp.toLocaleString()}</td>
                  <td>Level {member.level}</td>
                  <td className={member.fineDue ? "fine-amount" : "fine-none"}>
                    {member.fineDue ? formatMoney(member.fineDue) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="roster-footer">
          <span>Totals are calculated only from the six supplied weeks.</span>
          <span>Across the group: {allTimeCompleted}/{allTimeDays} step days completed.</span>
        </div>
      </section>
    );
  }

  function renderQuests() {
    return (
      <div className="quest-page-grid">
        <section className="panel full-panel quest-board">
          <SectionHeading
            eyebrow="LEVEL PROGRESSION"
            title="Quest board"
            action={<span className="quest-count">{quests.length} QUEST{quests.length === 1 ? "" : "S"}</span>}
          />
          <p className="panel-description">
            Add the side quests and XP rewards your group agrees on. Each quest can award its listed XP once per member.
          </p>
          {quests.length === 0 ? (
            <div className="empty-quest-board">
              <span className="quest-icon">✦</span>
              <strong>No side quests yet</strong>
              <p>Add a quest and the XP reward agreed by your group.</p>
            </div>
          ) : (
            <div className="quest-board-list">
              {quests.map((quest) => (
                <article className="quest-board-row" key={quest.id}>
                  <span className="quest-icon">✦</span>
                  <div className="quest-board-copy">
                    <span>SIDE QUEST</span>
                    <strong>{quest.name}</strong>
                    <small>{quest.description || "No details added."}</small>
                  </div>
                  <div className="quest-board-reward"><strong>+{quest.reward}</strong><small>XP</small></div>
                  <div className="quest-actions">
                    <select
                      value={questMemberSelections[quest.id] ?? ""}
                      onChange={(event) => setQuestMemberSelections((previous) => ({
                        ...previous,
                        [quest.id]: event.target.value,
                      }))}
                      aria-label={`Select member for ${quest.name}`}
                    >
                      <option value="">Select member</option>
                      {MEMBER_NAMES.map((name) => <option value={name} key={name}>{name}</option>)}
                    </select>
                    <button
                      className="button-primary"
                      onClick={() => completeQuest(quest.id)}
                      disabled={
                        !questMemberSelections[quest.id] ||
                        quest.completedBy?.includes(questMemberSelections[quest.id])
                      }
                    >
                      {quest.completedBy?.includes(questMemberSelections[quest.id])
                        ? "XP awarded"
                        : "Mark complete"}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
          <div className="history-note progression-note">
            A 10K day earns 100 XP. Each consecutive day after the first in the same week adds 10 XP, and a 7/7 week adds 100 XP. Level-up costs start at 100 XP and grow by 25% per level, rounded to the nearest XP.
          </div>
        </section>

        <aside className="panel add-quest-panel">
          <SectionHeading eyebrow="ADD A QUEST" title="Create a side quest" />
          <p className="panel-description">Enter the quest details and the XP reward set by your group.</p>
          <form className="quest-form" onSubmit={addQuest}>
            <label>
              Quest name
              <input
                value={questName}
                onChange={(event) => setQuestName(event.target.value)}
                placeholder="Quest name"
                maxLength={50}
                required
              />
            </label>
            <label>
              Quest details
              <textarea
                value={questDescription}
                onChange={(event) => setQuestDescription(event.target.value)}
                placeholder="Describe the quest"
                maxLength={140}
                rows={3}
              />
            </label>
            <label>
              XP reward agreed by the group
              <input
                type="number"
                min="1"
                step="1"
                value={questReward}
                onChange={(event) => setQuestReward(event.target.value)}
                placeholder="Enter XP"
                required
              />
            </label>
            <button className="button-primary form-submit" type="submit">Add quest <span>＋</span></button>
            {questNotice && <p className="form-notice" role="status">{questNotice}</p>}
          </form>
        </aside>
      </div>
    );
  }

  const pageTitles = {
    overview: ["Overview", "The 10K challenge, from your supplied attendance records."],
    leaderboard: ["Leaderboard", "Rankings calculated from completed days, streaks, and XP."],
    history: ["Week history", "Six supplied weeks, starting Tuesday, October 6, 2026."],
    members: ["Members", "Participation, completed days, XP, and fines by member."],
    quests: ["Quest board", "Add side quests and the XP rewards your group agrees on."],
  };

  const pageContent = {
    overview: renderOverview,
    leaderboard: renderLeaderboard,
    history: renderHistory,
    members: renderMembers,
    quests: renderQuests,
  };
  const [title, subtitle] = pageTitles[page];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a
          className="brand"
          href="#"
          aria-label="Step Circle home"
          onClick={(event) => {
            event.preventDefault();
            setPage("overview");
          }}
        >
          <span className="brand-mark"><span>SC</span></span>
          <span className="brand-name"><strong>STEP CIRCLE</strong><small>10K CHALLENGE</small></span>
        </a>
        <div className="group-switcher">
          <span className="group-switcher-icon">10K</span>
          <span><strong>STEP CIRCLE</strong><small>{MEMBER_NAMES.length} members · {WEEK_RECORDS.length} weeks recorded</small></span>
        </div>
        <span className="nav-caption">MENU</span>
        <nav className="main-nav" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => (
            <button
              className={`nav-item ${page === item.id ? "nav-active" : ""}`}
              key={item.id}
              aria-label={item.label}
              onClick={() => setPage(item.id)}
            >
              <span className="nav-glyph">{item.glyph}</span>
              <span>{item.label}</span>
              {item.id === "quests" && <i className="nav-count">{quests.length}</i>}
            </button>
          ))}
        </nav>
        <div className="sidebar-challenge">
          <div className="sidebar-challenge-icon">⚡</div>
          <span className="sidebar-challenge-label">LATEST RECORD</span>
          <strong>{getWeekLabel(selectedWeek)}</strong>
          <small>{formatWeekRange(selectedWeek)}</small>
          <div className="sidebar-mini-track">
            <span style={{ width: `${(selectedSummary.completedDays / selectedSummary.totalDays) * 100}%` }} />
          </div>
          <div className="sidebar-challenge-progress">
            <span>{selectedSummary.completedDays}/{selectedSummary.totalDays} step days</span>
            <b>{Math.round((selectedSummary.completedDays / selectedSummary.totalDays) * 100)}%</b>
          </div>
        </div>
        <div className="sidebar-bottom">
          <div className="data-import-status">
            <span className="live-dot" />
            <span>Attendance imported</span>
            <b>{WEEK_RECORDS.length} WEEKS</b>
          </div>
          <div className="sidebar-data-note">
            <strong>XP RULES ACTIVE</strong>
            <small>100 daily · +10 streak · +100 perfect week</small>
          </div>
          <div className="sidebar-foot">KEEP MOVING <span>✦</span></div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="mobile-brand"><span className="brand-mark"><span>SC</span></span><strong>STEP CIRCLE</strong></div>
          <div className="breadcrumb"><span>STEP CIRCLE</span><i>/</i><strong>{title}</strong></div>
          <div className="topbar-actions">
            <label className="week-select-wrap">
              <span>WEEK</span>
              <select
                value={selectedWeek.number}
                onChange={(event) => setSelectedWeekNumber(Number(event.target.value))}
                aria-label="Select recorded challenge week"
              >
                {weekOptions.map((week) => (
                  <option value={week.number} key={week.number}>
                    {getWeekLabel(week)} · {formatWeekRange(week)}
                  </option>
                ))}
              </select>
              <b>⌄</b>
            </label>
          </div>
        </header>
        <div className="page-wrap">
          <div className="page-heading">
            <div>
              <p className="page-overline">TUESDAY–MONDAY · {getWeekLabel(selectedWeek).toUpperCase()}</p>
              <h1>{title}</h1>
              <p>{subtitle}</p>
            </div>
            <div className="page-heading-date">
              <span className="live-dot" />
              {formatWeekRange(selectedWeek)}
              <span className="date-divider">·</span>
              {selectedSummary.participants} participants
            </div>
          </div>
          {pageContent[page]()}
          <footer className="page-footer">
            <span>STEP CIRCLE <i>✦</i> KEEP MOVING</span>
            <span>Only supplied attendance is included.</span>
          </footer>
        </div>
      </main>
    </div>
  );
}

export default App;
