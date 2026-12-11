"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  fetchMe,
  getAccessToken,
  login as apiLogin,
  logout as apiLogout,
  registerPatient as apiRegister,
  acceptPatientInvite as apiAcceptInvite,
  setAccessToken,
} from "./api";
import {
  DEMO_PATIENT_USER,
  DEMO_REVIEWER_USER,
} from "./demo-fixtures";
import type { AuthUser, UserRole } from "./types";

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  isDemoMode: boolean;
  authError: string | null;
  signIn: (email: string, password: string) => Promise<AuthUser>;
  signUpPatient: (payload: {
    email: string;
    password: string;
    display_name: string;
    consent_acknowledged: boolean;
  }) => Promise<AuthUser>;
  redeemInvite: (payload: {
    invite_token: string;
    email: string;
    password: string;
    consent_acknowledged: boolean;
  }) => Promise<AuthUser>;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
  enterDemoMode: (role: "patient" | "reviewer") => void;
  exitDemoMode: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const refreshUser = useCallback(async () => {
    const token = getAccessToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const me = await fetchMe();
      setUser(me);
      setIsDemoMode(false);
      setAuthError(null);
    } catch (err) {
      setUser(null);
      setAccessToken(null);
      setAuthError(
        err instanceof Error ? err.message : "Session verification failed"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const signIn = async (email: string, password: string): Promise<AuthUser> => {
    setAuthError(null);
    const res = await apiLogin({ email, password });
    setIsDemoMode(false);
    const me = res.user ?? (await fetchMe());
    setUser(me);
    return me;
  };

  const signUpPatient = async (payload: {
    email: string;
    password: string;
    display_name: string;
    consent_acknowledged: boolean;
  }): Promise<AuthUser> => {
    setAuthError(null);
    await apiRegister({ ...payload, consent_version: "v1.0" });
    setIsDemoMode(false);
    const me = await fetchMe();
    setUser(me);
    return me;
  };

  const redeemInvite = async (payload: {
    invite_token: string;
    email: string;
    password: string;
    consent_acknowledged: boolean;
  }): Promise<AuthUser> => {
    setAuthError(null);
    await apiAcceptInvite({ ...payload, consent_version: "v1.0" });
    setIsDemoMode(false);
    const me = await fetchMe();
    setUser(me);
    return me;
  };

  const signOut = async () => {
    if (isDemoMode) {
      setIsDemoMode(false);
      setUser(null);
      return;
    }
    await apiLogout();
    setUser(null);
  };

  const enterDemoMode = (role: "patient" | "reviewer") => {
    setAccessToken(null);
    setIsDemoMode(true);
    setAuthError(null);
    setUser(role === "patient" ? DEMO_PATIENT_USER : DEMO_REVIEWER_USER);
    setLoading(false);
  };

  const exitDemoMode = () => {
    setIsDemoMode(false);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isDemoMode,
        authError,
        signIn,
        signUpPatient,
        redeemInvite,
        signOut,
        refreshUser,
        enterDemoMode,
        exitDemoMode,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}

export function isReviewerRole(role?: UserRole | null): boolean {
  return role === "reviewer" || role === "admin";
}
