import { QueryProvider } from "@hotelos/query";
import type { ReactNode } from "react";
import { AuthProvider } from "@/features/auth/context/AuthContext";

interface ProvidersProps {
  children: ReactNode;
}

export default function Providers({ children }: ProvidersProps) {
  return (
    <QueryProvider>
      <AuthProvider>{children}</AuthProvider>
    </QueryProvider>
  );
}
