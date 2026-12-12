"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ExternalLink, Mail, MessageSquare, Phone } from "lucide-react";
import { PrimaryButton } from "@/components/ui/primitives";

export function ContactPanel({
  providerName,
  isSignedIn,
  contact,
}: {
  providerName: string;
  isSignedIn: boolean;
  contact: {
    preferredMethod: string;
    email: string | null;
    phone: string | null;
    portfolioContactUrl: string | null;
    otherContact: string | null;
    hasVisibleContact: boolean;
  };
}) {
  const [open, setOpen] = useState(false);

  if (!isSignedIn) {
    return (
      <Link href="/login">
        <PrimaryButton>Sign in to Contact</PrimaryButton>
      </Link>
    );
  }

  return (
    <div className="relative">
      <PrimaryButton onClick={() => setOpen((o) => !o)}>
        <MessageSquare className="h-4 w-4" />
        Contact {providerName.split(" ")[0]}
      </PrimaryButton>

      {open && (
        <div className="mt-3 rounded-lg border border-[#DCE4E9] bg-[#F4F7F9] p-4 text-[13.5px]">
          <p className="font-semibold text-[#202B33]">
            Permitted Contact Options (Preferred: {contact.preferredMethod})
          </p>
          {!contact.hasVisibleContact ? (
            <p className="mt-1.5 text-[#667784]">
              This member has chosen to keep their direct contact details private right now.
            </p>
          ) : (
            <ul className="mt-2 space-y-2 text-[#202B33]">
              {contact.email && (
                <li className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-[#176B87]" />
                  <a
                    href={`mailto:${contact.email}`}
                    className="font-medium text-[#176B87] hover:underline"
                  >
                    {contact.email}
                  </a>
                </li>
              )}
              {contact.phone && (
                <li className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-[#176B87]" />
                  <span>{contact.phone}</span>
                </li>
              )}
              {contact.portfolioContactUrl && (
                <li className="flex items-center gap-2">
                  <ExternalLink className="h-4 w-4 text-[#176B87]" />
                  <a
                    href={contact.portfolioContactUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-[#176B87] hover:underline"
                  >
                    {contact.portfolioContactUrl}
                  </a>
                </li>
              )}
              {contact.otherContact && <li>Other: {contact.otherContact}</li>}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
