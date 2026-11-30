import { useState } from "react";
import Navbar from "@/components/ui/Navbar.jsx";
import Sidebar from "@/components/hamburger/SideBar.jsx";
import {
  TwoFactorSecurityCard,
  ChangePasswordCard,
} from "@hotelos/ui/components";

export default function SettingsPage() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <div className="bg-background-50 text-brand-900 relative h-screen overflow-hidden">
      <Sidebar isMenuOpen={isMenuOpen} setIsMenuOpen={setIsMenuOpen} />

      <div
        className={`h-full overflow-y-auto transition-[margin] duration-300 ease-in-out ${
          isMenuOpen ? "ml-64" : "ml-0"
        }`}
      >
        <Navbar
          title="Kitchen Settings"
          subtitle="Manage account security, two-factor authentication, and terminal preferences."
          isMenuOpen={isMenuOpen}
          setIsMenuOpen={setIsMenuOpen}
        />

        <main className="mx-auto max-w-4xl px-4 py-8">
          <div className="space-y-6">
            <div>
              <h2 className="text-brand-900 text-xl font-bold">
                Account Security
              </h2>
              <p className="mt-1 text-sm text-neutral-400">
                Enhance your kitchen terminal security with two-factor
                authentication.
              </p>
            </div>

            <TwoFactorSecurityCard />
            <ChangePasswordCard />
          </div>
        </main>
      </div>
    </div>
  );
}
