"use client";

import React, { createContext, useContext, useState } from "react";

export type WorkspaceRole = "doctor" | "patient";

interface RoleContextValue {
  role: WorkspaceRole;
  setRole: (role: WorkspaceRole) => void;
}

const RoleContext = createContext<RoleContextValue>({
  role: "doctor",
  setRole: () => {},
});

export function RoleProvider({ children }: { children: React.ReactNode }) {
  const [role, setRole] = useState<WorkspaceRole>("doctor");
  return (
    <RoleContext.Provider value={{ role, setRole }}>
      {children}
    </RoleContext.Provider>
  );
}

export function useWorkspaceRole() {
  return useContext(RoleContext);
}
