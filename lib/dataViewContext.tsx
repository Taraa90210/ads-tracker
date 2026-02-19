"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";

export type SelectedDataView = "all" | "campaigns" | "devices";

interface DataViewContextValue {
  selectedDataView: SelectedDataView;
  setSelectedDataView: (view: SelectedDataView) => void;
}

const DataViewContext = createContext<DataViewContextValue | undefined>(undefined);

export function DataViewProvider({ children }: { children: React.ReactNode }) {
  const [selectedDataView, setSelectedDataViewState] = useState<SelectedDataView>("all");

  const setSelectedDataView = useCallback((view: SelectedDataView) => {
    setSelectedDataViewState(view);
  }, []);

  const value = useMemo(() => ({ selectedDataView, setSelectedDataView }), [selectedDataView, setSelectedDataView]);

  return (
    <DataViewContext.Provider value={value}>{children}</DataViewContext.Provider>
  );
}

export function useSelectedDataView() {
  const ctx = useContext(DataViewContext);
  if (!ctx) throw new Error("useSelectedDataView must be used within DataViewProvider");
  return ctx;
}



