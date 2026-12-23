export const calculateWellnessScore = (habits, logs) => {
  if (!habits.length) return 0;

  const completionRate = logs.length / (habits.length * 7);
  const score = Math.min(100, Math.round(completionRate * 100));
  return score;
};