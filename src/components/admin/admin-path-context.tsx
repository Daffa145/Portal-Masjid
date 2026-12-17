"use client";

import { createContext, useCallback, useContext } from "react";
import { buildAdminPath } from "@/lib/paths";

interface AdminPathContextValue {
  adminSlug: string;
}

const AdminPathContext = createContext<AdminPathContextValue>({
  adminSlug: "",
});

export function AdminPathProvider({
  adminSlug,
  children,
}: {
  adminSlug: string;
  children: React.ReactNode;
}) {
  return (
    <AdminPathContext.Provider value={{ adminSlug }}>
      {children}
    </AdminPathContext.Provider>
  );
}

export function useAdminPath() {
  const { adminSlug } = useContext(AdminPathContext);
  return useCallback(
    (subPath = "") => buildAdminPath(adminSlug, subPath),
    [adminSlug]
  );
}
