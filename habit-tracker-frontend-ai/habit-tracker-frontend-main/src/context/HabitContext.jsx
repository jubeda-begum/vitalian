import React, { createContext, useContext, useState } from "react";

const HabitContext = createContext(null);

export function HabitProvider({ children }) {
  const [habits, setHabits] = useState([]);

  const value = { habits, setHabits };

  return (
    <HabitContext.Provider value={value}>{children}</HabitContext.Provider>
  );
}

export function useHabits() {
  return useContext(HabitContext);
}

export default HabitContext;
