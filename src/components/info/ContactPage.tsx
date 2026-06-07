"use client";

import { motion } from "framer-motion";
import { Mail, MessageSquare, HelpCircle, ExternalLink } from "lucide-react";

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.04 } },
};

const item = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3 } },
};

const contacts = [
  {
    icon: Mail,
    label: "Support",
    email: "support@readingos.app",
    desc: "Technical issues, bug reports, and troubleshooting",
    color: "#7BAF8E",
  },
  {
    icon: MessageSquare,
    label: "General Inquiries",
    email: "contact@readingos.app",
    desc: "Questions, feedback, and general correspondence",
    color: "#6B9EC4",
  },
  {
    icon: HelpCircle,
    label: "FAQ Requests",
    email: "faq@readingos.app",
    desc: "Suggestions for new FAQ topics or documentation",
    color: "#A38E4A",
  },
];

export default function ContactPage() {
  const handleCopy = (email: string) => {
    navigator.clipboard.writeText(email);
  };

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="p-5 md:p-8 lg:p-10 max-w-3xl mx-auto space-y-6"
    >
      {/* Header */}
      <motion.div variants={item} className="text-center space-y-3 pb-2">
        <div className="w-14 h-14 rounded-2xl bg-[#7BAF8E]/10 flex items-center justify-center mx-auto">
          <Mail className="size-7 text-[#7BAF8E]" />
        </div>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Contact Us</h1>
        <p className="text-sm text-muted-foreground max-w-xl mx-auto">
          We'd love to hear from you. Reach out using the channels below.
        </p>
      </motion.div>

      {/* Contact Cards */}
      {contacts.map((c) => {
        const Icon = c.icon;
        return (
          <motion.div key={c.label} variants={item} className="card-lith p-5 md:p-6">
            <div className="flex items-start gap-4">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                style={{ backgroundColor: `${c.color}15` }}
              >
                <Icon className="size-5" style={{ color: c.color }} />
              </div>
              <div className="flex-1 min-w-0">
                <h2 className="text-sm font-semibold">{c.label}</h2>
                <p className="text-xs text-muted-foreground mt-0.5">{c.desc}</p>
                <div className="flex items-center gap-2 mt-2">
                  <a
                    href={`mailto:${c.email}`}
                    className="text-sm font-medium text-[#7BAF8E] hover:underline truncate"
                  >
                    {c.email}
                  </a>
                  <button
                    onClick={() => handleCopy(c.email)}
                    className="text-[10px] font-medium text-muted-foreground hover:text-foreground px-1.5 py-0.5 rounded-md bg-secondary/50 hover:bg-secondary transition-colors shrink-0"
                    title="Copy email address"
                  >
                    Copy
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        );
      })}

      {/* Response Time */}
      <motion.div variants={item} className="card-lith p-5 space-y-2 text-center">
        <p className="text-sm text-muted-foreground">
          We aim to respond to all inquiries within <strong className="text-foreground">48 hours</strong>.
          For bug reports, please include as much detail as possible — browser version, device type, 
          and steps to reproduce the issue.
        </p>
      </motion.div>

      <div className="h-4" />
    </motion.div>
  );
}
