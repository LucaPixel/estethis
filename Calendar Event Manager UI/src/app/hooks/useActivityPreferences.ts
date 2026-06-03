import { useEffect, useState } from "react";
import {
  getActivitySnapshot,
  setPreferredPage,
  subscribeToActivityChanges,
  type ActivitySnapshot,
  type PreferredPage,
} from "../lib/activity";

export function useActivityPreferences() {
  const [snapshot, setSnapshot] = useState<ActivitySnapshot>(() => getActivitySnapshot());

  useEffect(() => subscribeToActivityChanges(() => setSnapshot(getActivitySnapshot())), []);

  const updatePreferredPage = (page: PreferredPage) => {
    setPreferredPage(page);
    setSnapshot(getActivitySnapshot());
  };

  return {
    snapshot,
    updatePreferredPage,
  };
}
