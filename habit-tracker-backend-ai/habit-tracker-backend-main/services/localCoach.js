/**
 * Built-in "smart" features that need no AI service and no API key.
 * Everything here is plain rules applied to the user's own habit data
 * (the summary built by services/aiContext.js), so it is free, instant and private.
 */

const weeklyTarget = (h) => (h.frequency === "weekly" ? 1 : 7);
const unitOf = (h) => (weeklyTarget(h) === 1 ? "time" : "days");
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const pickByDay = (list, today) => list[Number(String(today).replace(/-/g, "")) % list.length];
const byWeeklyRateAsc = (a, b) => a.weeklyRate - b.weeklyRate || a.currentStreak - b.currentStreak;
const byWeeklyRateDesc = (a, b) => b.weeklyRate - a.weeklyRate || b.currentStreak - a.currentStreak;

const TIPS = {
  fitness: [
    "Lay out your workout clothes the night before.",
    "Start with just 10 minutes. A short session still builds the habit.",
    "Pair it with something you enjoy, like a favourite playlist.",
  ],
  nutrition: [
    "Keep a water bottle or healthy snack where you can see it.",
    "Prepare the healthy option ahead so it becomes the easy choice.",
    "Tie it to a meal you already have, like a glass of water before breakfast.",
  ],
  mindfulness: [
    "Start with 2 minutes of slow breathing.",
    "Attach it to something you already do, like right after brushing your teeth.",
    "Do it at the same time every day so it becomes automatic.",
  ],
  sleep: [
    "Keep a steady bedtime and wake time, even on weekends.",
    "Put screens away 30 minutes before bed.",
    "Keep the room cool, dark and quiet.",
  ],
  general: [
    "Make it so small it feels almost too easy, then build from there.",
    "Do it at the same time and place every day.",
    "Set a reminder on the habit card so you don't have to remember.",
  ],
};
const tipFor = (habit, today) => pickByDay(TIPS[habit.category] || TIPS.general, today);

/* ------------------------------------------------------------------ */
/* 1. Weekly review (dashboard card)                                   */
/* ------------------------------------------------------------------ */

export function localInsights(ctx) {
  const { habits, totals, mood, today } = ctx;
  const n = habits.length;
  const avg = totals.avgWeeklyRate;
  const week = totals.completionsLast7;

  const best = [...habits].sort(byWeeklyRateDesc)[0];
  const worst = [...habits].sort(byWeeklyRateAsc)[0];
  const atRisk = habits.filter((h) => h.streakAtRisk).sort((a, b) => b.streakIfDoneToday - a.streakIfDoneToday)[0];
  const notDone = habits.filter((h) => !h.doneToday);
  const longest = [...habits].filter((h) => h.currentStreak >= 2).sort((a, b) => b.currentStreak - a.currentStreak)[0];

  let tier = "low";
  let headline = "Small steps count. Start again today";
  if (week === 0) headline = "Ready for your first step?";
  else if (avg >= 80) [tier, headline] = ["high", "A strong week. Keep it going"];
  else if (avg >= 50) [tier, headline] = ["mid", "Solid progress this week"];
  else if (avg >= 20) [tier, headline] = ["mid", "Momentum is building"];

  const summary =
    `You logged ${plural(week, "check-in")} across ${plural(n, "habit")} in the last 7 days, ` +
    `averaging ${avg}% of your weekly target. ${totals.doneToday} of ${n} done today.`;

  const wins = [];
  if (best && best.doneLast7 > 0) {
    const streakNote = longest && longest.id === best.id ? `, on a ${longest.currentStreak}-day streak` : "";
    wins.push(`${best.title}: ${best.doneLast7} of ${weeklyTarget(best)} ${unitOf(best)} this week (${best.weeklyRate}%)${streakNote}`);
  }
  if (longest && longest.id !== best?.id) wins.push(`${longest.title} is on a ${longest.currentStreak}-day streak`);
  if (wins.length < 2 && mood.avgLast7 >= 4) wins.push(`Your mood averaged ${mood.avgLast7}/5 this week`);
  if (wins.length < 2 && mood.moodLink && mood.moodLink.avgMoodOnActiveDays - mood.moodLink.avgMoodOnQuietDays >= 0.3) {
    wins.push(`Your mood is higher on days you complete more habits (${mood.moodLink.avgMoodOnActiveDays} vs ${mood.moodLink.avgMoodOnQuietDays})`);
  }

  const watchouts = [];
  if (atRisk) watchouts.push(`Your ${atRisk.streakIfDoneToday - 1}-day streak on ${atRisk.title} ends if you skip today`);
  if (worst && worst.weeklyRate < 50 && (n > 1 ? worst.id !== best?.id : true)) {
    watchouts.push(`${worst.title} was done ${worst.doneLast7} of ${weeklyTarget(worst)} ${unitOf(worst)} (${worst.weeklyRate}%)`);
  }
  if (watchouts.length < 2 && mood.avgLast7 !== null && mood.avgLast7 < 3) {
    watchouts.push(`Your mood has been lower this week (${mood.avgLast7}/5). Keep habits small and be kind to yourself`);
  }

  const focus = atRisk || [...notDone].sort(byWeeklyRateAsc)[0] || null;
  let tip;
  if (atRisk) tip = `Do "${atRisk.title}" today to keep your ${atRisk.streakIfDoneToday - 1}-day streak alive.`;
  else if (focus) tip = `Try "${focus.title}" first today. ${tipFor(focus, today)}`;
  else tip = "Everything is done for today. Rest well and look forward to tomorrow.";

  const nudges = {
    high: ["Consistency is your superpower.", "You're building something real.", "Keep the chain unbroken."],
    mid: ["Every check-in counts.", "Progress over perfection.", "You're closer than you think."],
    low: ["Start small, start today.", "One habit is enough to begin.", "A fresh day is a fresh start."],
  };

  return {
    headline,
    summary,
    wins: wins.slice(0, 2),
    watchouts: watchouts.slice(0, 2),
    tip,
    nudge: pickByDay(nudges[tier], today),
    focusHabit: focus ? { id: focus.id, title: focus.title } : null,
  };
}

/* ------------------------------------------------------------------ */
/* 2. Coach chat                                                       */
/* ------------------------------------------------------------------ */

const has = (text, words) => words.some((w) => new RegExp(`\\b${w}`, "i").test(text));

export function localCoachReply(message, ctx) {
  const text = String(message || "").toLowerCase();
  const { habits, totals, mood, today } = ctx;
  const n = habits.length;
  const avg = totals.avgWeeklyRate;
  const best = [...habits].sort(byWeeklyRateDesc)[0];
  const worst = [...habits].sort(byWeeklyRateAsc)[0];
  const status = n ? `Today: ${totals.doneToday} of ${n} habits done.` : "";

  // a habit the user mentioned by name (e.g. "evening walk" -> "Take a 10-minute walk")
  const askedKeys = contentKeys(text);
  const mentioned = habits.find((h) => [...contentKeys(h.title)].some((k) => askedKeys.has(k) && !isWeakKey(k)));

  // someone in distress matters more than any habit advice
  if (has(text, ["suicid", "kill myself", "end my life", "self[- ]?harm", "hurt myself", "want to die", "hopeless", "worthless", "no reason to live", "can't go on"])) {
    return (
      "I'm really sorry you're feeling this way, and I'm glad you said it. Please reach out right now to someone you trust, " +
      "or contact your local emergency number or a crisis helpline in your area. You deserve real support from a person. " +
      "I can only look at your habit data, so I'm not the right help for this."
    );
  }

  if (!n && !has(text, ["tip", "how (do|can|to)", "motivat", "remind", "notif", "idea", "suggest", "sleep", "water", "exercise", "workout", "meditat"])) {
    return "You haven't added any habits yet. Add one small habit you can do in under two minutes, or tap 'Get habit ideas' and tell me your goal.";
  }

  if (text.length < 28 && has(text, ["hi", "hello", "hey", "good morning", "good afternoon", "good evening"])) {
    return `Hi! ${status} Ask me about your progress, your streaks, or what to focus on today.`;
  }
  if (has(text, ["thanks", "thank you"])) return "You're welcome! Keep going, one habit at a time.";

  if (has(text, ["weak", "worst", "struggl", "miss", "skip", "fail", "why", "hard", "difficult", "can't", "cannot"]) && n) {
    const subject = mentioned || worst;
    if (!mentioned && worst.weeklyRate >= 80) {
      return `Nothing is really struggling. Even your lowest habit, ${worst.title}, is at ${worst.weeklyRate}% this week. Keep your routine steady.`;
    }
    return (
      `${subject.title}: done ${subject.doneLast7} of ${weeklyTarget(subject)} ${unitOf(subject)} this week (${subject.weeklyRate}%)${mentioned ? "" : ", your weakest habit"}.\n` +
      `Try this: ${tipFor(subject, today)}\n` +
      "If it still feels hard, shrink it to a 2-minute version until it sticks, then build up."
    );
  }

  if (has(text, ["plan", "today", "focus", "priorit", "what should i", "next step", "start with"]) && n) {
    const todo = habits
      .filter((h) => !h.doneToday)
      .sort((a, b) => Number(b.streakAtRisk) - Number(a.streakAtRisk) || b.streakIfDoneToday - a.streakIfDoneToday || byWeeklyRateAsc(a, b))
      .slice(0, 3);
    if (!todo.length) return `Everything is done for today. Nice work! ${best ? `${best.title} is your strongest habit this week.` : ""}`.trim();
    const lines = todo.map((h, i) => {
      const why = h.streakAtRisk
        ? `protect your ${h.streakIfDoneToday - 1}-day streak`
        : h.weeklyRate < 50
        ? `only ${h.weeklyRate}% this week, try the 2-minute version`
        : "you're doing well, keep it up";
      return `${i + 1}. ${h.title} (${why})`;
    });
    return `Here's a simple plan for today:\n${lines.join("\n")}\n${status}`;
  }

  if (has(text, ["streak"]) && n) {
    const active = habits.filter((h) => h.currentStreak > 0).sort((a, b) => b.currentStreak - a.currentStreak).slice(0, 3);
    const record = [...habits].sort((a, b) => b.bestStreak - a.bestStreak)[0];
    const parts = [];
    parts.push(
      active.length
        ? `Active streaks: ${active.map((h) => `${h.title} (${h.currentStreak} days)`).join(", ")}.`
        : "You have no active streaks right now. Complete a habit today to start one."
    );
    if (record && record.bestStreak > 0) parts.push(`Your best streak ever is ${record.bestStreak} days on ${record.title}.`);
    const risk = habits.find((h) => h.streakAtRisk);
    if (risk) parts.push(`Do ${risk.title} today to keep your ${risk.streakIfDoneToday - 1}-day streak going.`);
    return parts.join("\n");
  }

  if (has(text, ["mood", "feel", "stress", "anxi", "sad", "depress", "overwhelm", "down"])) {
    if (!mood.entriesLast30) return "You haven't logged your mood yet. Log it on the Mood page for a week, and I can show how it connects to your habits.";
    const parts = [`Your mood averaged ${mood.avgLast7 ?? "n/a"}/5 over the last 7 days and ${mood.avgLast30}/5 over 30 days.`];
    if (mood.moodLink) {
      const diff = Math.round((mood.moodLink.avgMoodOnActiveDays - mood.moodLink.avgMoodOnQuietDays) * 10) / 10;
      if (diff > 0) parts.push(`On days you complete more habits it averages ${mood.moodLink.avgMoodOnActiveDays}, versus ${mood.moodLink.avgMoodOnQuietDays} on quieter days.`);
    }
    parts.push(
      has(text, ["stress", "anxi", "sad", "depress", "overwhelm"])
        ? "If these feelings last or feel heavy, please talk to a doctor, a counsellor or someone you trust. On hard days, just do your smallest habit."
        : "On low days, pick your smallest habit and call that a win."
    );
    return parts.join("\n");
  }

  if (has(text, ["how am i", "progress", "doing", "summary", "overview", "week", "review", "stats", "score"]) && n) {
    const parts = [`This week: ${plural(totals.completionsLast7, "check-in")} across ${plural(n, "habit")}, ${avg}% of your target.`];
    if (best && best.doneLast7 > 0) parts.push(`Strongest: ${best.title} (${best.weeklyRate}%).`);
    if (worst && worst.id !== best?.id && worst.weeklyRate < 80) parts.push(`Needs attention: ${worst.title} (${worst.weeklyRate}%).`);
    if (mood.avgLast7 !== null) parts.push(`Mood averaged ${mood.avgLast7}/5.`);
    parts.push(status);
    return parts.join("\n");
  }

  if (has(text, ["best", "strong", "proud", "good at"]) && n) {
    return best && best.doneLast7 > 0
      ? `${best.title} is your strongest habit: ${best.doneLast7} of ${weeklyTarget(best)} ${unitOf(best)} this week (${best.weeklyRate}%), with a best streak of ${best.bestStreak} days.`
      : "Nothing stands out yet. Complete a few habits this week and I'll tell you which one is strongest.";
  }

  if (has(text, ["motivat", "lazy", "tired", "give up", "quit", "discourag", "demotivat"])) {
    return (
      "It's normal to lose energy sometimes. Don't aim for perfect, aim for never missing twice in a row.\n" +
      (best && best.bestStreak > 1 ? `You've already reached a ${best.bestStreak}-day streak on ${best.title}, so you know you can do it.\n` : "") +
      "Pick your easiest habit and do just the first two minutes."
    );
  }

  if (has(text, ["remind", "notif"])) {
    return "Open a habit card, tap the bell icon, choose Edit, pick the days and a time, and save. Keep the app open in a browser tab so the reminder can fire.";
  }
  if (has(text, ["new habit", "add (a )?habit", "idea", "suggest"])) {
    return "Tap 'Get habit ideas', tell me your goal (for example 'sleep better'), and add the ones you like with one click. Or use 'Add habit' to create your own.";
  }

  const topic = has(text, ["sleep", "bed", "nap", "insomnia"]) ? "sleep"
    : has(text, ["water", "hydrat", "diet", "eat", "food", "nutrition", "meal"]) ? "nutrition"
    : has(text, ["exercise", "workout", "walk", "run", "gym", "fitness", "yoga"]) ? "fitness"
    : has(text, ["meditat", "mindful", "breath", "calm"]) ? "mindfulness" : null;
  if (topic) {
    return `${TIPS[topic].map((t) => `- ${t}`).join("\n")}\nThis is general wellness advice, not medical advice.`;
  }

  if (has(text, ["tip", "how (do|can|to)", "build", "consisten", "advice", "habit stack"])) {
    return (
      "Four things that make habits stick:\n" +
      "- Start tiny (the 2-minute rule).\n" +
      "- Attach it to something you already do (habit stacking).\n" +
      "- Same time and place every day.\n" +
      "- Never miss twice in a row."
    );
  }

  return (
    "I can help with: your progress this week, what to focus on today, your streaks, your weakest habit, mood patterns and habit-building tips.\n" +
    `Try asking: "How am I doing this week?"${status ? `\n${status}` : ""}`
  );
}

/* ------------------------------------------------------------------ */
/* 3. Quick log: understand "walked 30 min, drank water, feeling good"  */
/* ------------------------------------------------------------------ */

const STOP = new Set(("a an the and or but of to in on at for with my your i me we it is was were am are be been do did does done " +
  "have has had just some today yesterday this that really very also then so out up about after before during again more less " +
  "min mins minute minutes hr hrs hour hours sec secs day days time times km kg ml l lt litre litres liter liters feeling felt feel").split(" "));

// words that mean the same thing: all map to one concept
const GROUPS = [
  ["water", "hydrat", "hydration", "glass", "sip"],
  ["walk", "stroll", "steps"],
  ["run", "ran", "jog", "jogg", "sprint"],
  ["gym", "workout", "exercis", "train", "lift", "lifted", "weights", "fitness"],
  ["yoga", "stretch", "pilates"],
  ["meditat", "mindful", "breath", "breathing"],
  ["sleep", "slept", "bedtime", "nap", "rest"],
  ["read", "book", "pages"],
  ["journal", "diary", "wrote", "write", "gratitude"],
  ["eat", "ate", "food", "meal", "breakfast", "lunch", "dinner", "cook", "fruit", "vegetable", "salad"],
  ["drink", "drank", "drunk"],
  ["cycle", "cycling", "bike", "biking", "rode"],
  ["swim", "swam", "swimming"],
  ["study", "studied", "homework", "revis"],
  ["vitamin", "medicine", "supplement", "pill"],
];
const WEAK = new Set(["drink", "drank", "drunk", "take", "took", "make", "made", "get", "got", "go", "went", "rest"]);

const stem = (w) => (w.length > 4 ? w.replace(/(ing|ed|es|s)$/, "") : w);
const keyOf = (word) => {
  const s = stem(word);
  const i = GROUPS.findIndex((g) => g.some((x) => x === word || x === s || word.startsWith(x) || s.startsWith(x)));
  return i === -1 ? `w:${s}` : `g:${i}`;
};
const contentKeys = (text) =>
  new Set(
    String(text || "")
      .toLowerCase()
      .replace(/[^a-z\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 2 && !STOP.has(w))
      .map(keyOf)
  );
const isWeakKey = (k) => k.startsWith("g:") && GROUPS[Number(k.slice(2))].some((x) => WEAK.has(x));

const MOOD_WORDS = {
  5: ["great", "amazing", "fantastic", "awesome", "excellent", "wonderful", "thrilled", "energetic"],
  4: ["good", "happy", "well", "positive", "calm", "relaxed", "better", "fine today"],
  3: ["okay", "ok", "fine", "alright", "average", "meh", "neutral"],
  2: ["low", "tired", "stressed", "anxious", "worried", "down", "sad", "drained", "exhausted", "upset"],
  1: ["terrible", "awful", "horrible", "miserable", "worst", "depressed"],
};
const NEGATION = /\b(not|no|never|skipped|skip|missed|miss|without|couldnt|wont)\b/;

function moodOfClause(clause, negated) {
  for (const [score, words] of Object.entries(MOOD_WORDS)) {
    if (words.some((w) => new RegExp(`\\b${w}\\b`).test(clause))) {
      const v = Number(score);
      if (!negated) return v;
      return v >= 4 ? 2 : v <= 2 ? 3 : 3; // "not feeling good" -> low, "not sad" -> okay
    }
  }
  return null;
}

export function localQuickLog(rawText, ctx) {
  const normalised = String(rawText || "").toLowerCase().replace(/n['’]t\b/g, " not").replace(/\bcan not\b/g, "cannot");
  const clauses = normalised.split(/[,.;!?\n]|\b(?:and|but|then|also|plus|while)\b/).map((c) => c.trim()).filter(Boolean);

  const matches = [];
  const seen = new Set();
  const unmatched = [];
  const moods = [];

  clauses.forEach((clause) => {
    const negated = NEGATION.test(clause);
    const mood = moodOfClause(clause, negated);
    if (mood !== null) moods.push(mood);
    if (negated) return; // "did not do yoga" must not tick yoga

    const clauseKeys = contentKeys(clause);
    let matchedAny = false;
    ctx.habits.forEach((h) => {
      const habitKeys = contentKeys(`${h.title} ${h.description || ""}`);
      const titleKeys = contentKeys(h.title);
      const shared = [...titleKeys].filter((k) => clauseKeys.has(k) && !isWeakKey(k));
      const sharedDesc = [...habitKeys].filter((k) => clauseKeys.has(k) && !isWeakKey(k));
      if (shared.length || (!titleKeys.size && sharedDesc.length)) {
        matchedAny = true;
        if (!seen.has(String(h.id))) {
          seen.add(String(h.id));
          matches.push({
            habitId: h.id,
            title: h.title,
            category: h.category,
            evidence: clause.split(/\s+/).slice(0, 8).join(" ").slice(0, 60),
            alreadyDoneToday: h.doneToday,
          });
        }
      }
    });

    // something they did that isn't tracked (ignore clauses that only describe a mood)
    if (!matchedAny && mood === null) {
      const meaningful = [...clauseKeys].filter((k) => !k.startsWith("w:") || k.length > 4);
      if (meaningful.length && unmatched.length < 3) unmatched.push(clause.slice(0, 40));
    }
  });

  const mood = moods.length ? Math.max(1, Math.min(5, Math.round(moods.reduce((a, b) => a + b, 0) / moods.length))) : null;

  let summary;
  if (matches.length) {
    summary = `Got it: ${matches.map((m) => m.title).join(", ")}${mood ? `, and your mood is ${mood}/5` : ""}.`;
  } else if (mood) {
    summary = `I didn't spot a habit, but I understood your mood as ${mood}/5.`;
  } else {
    summary = "I couldn't match that to your habits. Try using the habit's name, for example 'did my yoga'.";
  }

  return { matches, mood, unmatched, summary };
}

/* ------------------------------------------------------------------ */
/* 4. Habit ideas for a goal                                           */
/* ------------------------------------------------------------------ */

const IDEAS = {
  sleep: {
    words: ["sleep", "insomnia", "bed", "rest", "tired", "nap", "wake"],
    items: [
      ["No screens 30 minutes before bed", "sleep", "daily", "Put your phone away 30 minutes before you plan to sleep.", "Less late-night light and scrolling makes it easier to fall asleep."],
      ["Same bedtime every night", "sleep", "daily", "Go to bed within 30 minutes of the same time each night.", "A steady schedule trains your body clock."],
      ["Evening wind-down routine", "mindfulness", "daily", "Spend 10 minutes on something calm, like reading or stretching.", "A calm routine signals to your body that it's time to sleep."],
      ["Morning daylight walk", "fitness", "daily", "Step outside for 10 minutes of daylight after waking.", "Morning light helps set your sleep rhythm."],
    ],
  },
  energy: {
    words: ["energy", "energetic", "fatigue", "lazy", "active", "stamina", "tired"],
    items: [
      ["Drink a glass of water on waking", "nutrition", "daily", "Drink one full glass of water before your morning tea or coffee.", "Hydration helps you feel more alert."],
      ["10-minute walk", "fitness", "daily", "Walk for 10 minutes outdoors, ideally in daylight.", "Light movement boosts energy without exhausting you."],
      ["Eat a balanced breakfast", "nutrition", "daily", "Include protein and fibre in your first meal.", "Steady fuel helps avoid mid-morning crashes."],
      ["Stretch break", "fitness", "daily", "Stand up and stretch for 3 minutes every few hours.", "Breaking up long sitting helps you feel fresher."],
    ],
  },
  stress: {
    words: ["stress", "anxiety", "anxious", "calm", "relax", "mindful", "overwhelm", "peace", "worry", "meditat"],
    items: [
      ["2-minute breathing", "mindfulness", "daily", "Breathe in for 4 seconds and out for 6, for 2 minutes.", "Slow breathing helps your body settle."],
      ["Gratitude note", "mindfulness", "daily", "Write one thing that went well today.", "Noticing good moments shifts your attention away from worry."],
      ["Evening walk", "fitness", "daily", "Take a 15-minute walk without your phone.", "Gentle movement is a simple way to release tension."],
      ["Digital pause", "mindfulness", "daily", "Take a 30-minute break from notifications.", "Less input leaves more room to recover."],
    ],
  },
  nutrition: {
    words: ["eat", "diet", "food", "nutrition", "healthy eating", "weight", "meal", "fruit", "vegetable", "junk", "sugar"],
    items: [
      ["Eat one serving of vegetables", "nutrition", "daily", "Add vegetables or salad to one meal.", "Small additions are easier to keep than big diet changes."],
      ["Eat a piece of fruit", "nutrition", "daily", "Have one fruit as a snack.", "A simple swap for processed snacks."],
      ["Drink 8 glasses of water", "nutrition", "daily", "Spread eight glasses across the day.", "Staying hydrated supports energy and appetite awareness."],
      ["Plan tomorrow's meals", "nutrition", "daily", "Spend 5 minutes each evening deciding what you'll eat.", "Planning makes the healthy choice the easy choice."],
    ],
  },
  fitness: {
    words: ["fit", "exercise", "workout", "strength", "run", "gym", "steps", "walk", "muscle", "stronger", "active"],
    items: [
      ["Take a 10-minute walk", "fitness", "daily", "Walk outside for 10 minutes.", "An easy daily base you can build on."],
      ["Strength session", "fitness", "weekly", "Do one bodyweight session (squats, push-ups, planks).", "Strength work benefits from rest days, so weekly is a good start."],
      ["Morning stretch", "fitness", "daily", "Stretch for 5 minutes after waking.", "Keeps you mobile and eases you into the day."],
      ["Take the stairs", "fitness", "daily", "Choose stairs instead of the lift when you can.", "Tiny bits of activity add up."],
    ],
  },
  focus: {
    words: ["focus", "study", "productiv", "work", "read", "concentrat", "learn", "exam", "career"],
    items: [
      ["25-minute focus block", "general", "daily", "Work on one task for 25 minutes with notifications off.", "Short, protected blocks are easier to start."],
      ["Read 10 pages", "general", "daily", "Read 10 pages of a book or study material.", "Small daily reading adds up quickly."],
      ["Plan tomorrow's top 3", "general", "daily", "Write your three most important tasks each evening.", "Knowing your priorities removes morning indecision."],
      ["Phone-free first hour", "mindfulness", "daily", "Avoid your phone for the first hour after waking.", "Starting calm protects your focus."],
    ],
  },
  mood: {
    words: ["happy", "happiness", "mood", "positive", "gratitude", "joy", "confidence", "lonely", "social"],
    items: [
      ["Gratitude note", "mindfulness", "daily", "Write down one thing you're grateful for.", "Noticing good things lifts mood over time."],
      ["Message a friend", "general", "weekly", "Send a message to someone you care about.", "Connection is one of the strongest mood boosters."],
      ["Daylight walk", "fitness", "daily", "Walk for 10 minutes outdoors.", "Light and movement both support mood."],
      ["Do one thing you enjoy", "general", "daily", "Spend 15 minutes on a hobby just for fun.", "Enjoyment is part of wellbeing, not a reward for finishing work."],
    ],
  },
  screen: {
    words: ["phone", "screen", "social media", "scroll", "instagram", "youtube", "gaming", "addict"],
    items: [
      ["No phone at meals", "mindfulness", "daily", "Keep your phone out of reach during one meal.", "Builds a small, easy boundary."],
      ["Social media limit", "general", "daily", "Keep social apps to a set 30 minutes.", "A clear limit beats good intentions."],
      ["Phone charges outside the bedroom", "sleep", "daily", "Charge your phone away from your bed.", "Removes late-night scrolling."],
      ["Replace one scroll with a walk", "fitness", "daily", "When you reach for your phone out of boredom, walk for 5 minutes.", "Gives your hands and mind something better to do."],
    ],
  },
};
const GENERAL_IDEAS = [
  ["Drink a glass of water", "nutrition", "daily", "Drink one glass of water as soon as you wake up.", "A tiny habit that's easy to keep."],
  ["Take a 10-minute walk", "fitness", "daily", "Walk for 10 minutes outdoors.", "Light movement supports body and mind."],
  ["2-minute breathing", "mindfulness", "daily", "Breathe slowly for 2 minutes.", "A short reset you can do anywhere."],
  ["Sleep at a regular time", "sleep", "daily", "Go to bed around the same time each night.", "Consistent sleep supports everything else."],
  ["Read 10 pages", "general", "daily", "Read 10 pages of a book you enjoy.", "Small daily reading adds up quickly."],
  ["Gratitude note", "mindfulness", "daily", "Write down one thing that went well today.", "Noticing good moments lifts mood over time."],
  ["Stretch for 5 minutes", "fitness", "daily", "Stretch gently for 5 minutes after waking.", "Keeps you mobile and eases you into the day."],
];

export function localSuggestions(goal, ctx) {
  const text = String(goal || "").toLowerCase();
  const scored = Object.values(IDEAS)
    .map((t) => ({ t, score: t.words.filter((w) => text.includes(w)).length }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2);

  const pool = scored.length ? scored.flatMap((x) => x.t.items) : GENERAL_IDEAS;
  const have = new Set(ctx.habits.map((h) => String(h.title).toLowerCase()));
  const out = [];
  const seen = new Set();
  // interleave topics so two goals both show up
  const lists = scored.length > 1 ? scored.map((x) => x.t.items) : [pool];
  for (let i = 0; out.length < 5 && i < 5; i++) {
    for (const list of lists) {
      const item = list[i];
      if (!item) continue;
      const key = item[0].toLowerCase();
      if (have.has(key) || seen.has(key) || out.length >= 5) continue;
      seen.add(key);
      out.push({ title: item[0], category: item[1], frequency: item[2], description: item[3], why: item[4] });
    }
  }
  return out;
}