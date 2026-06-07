"use client";

import { motion } from "framer-motion";
import { Shield, CheckCircle } from "lucide-react";

const PRIVACY_FEATURES = [
  "No Account Required",
  "No Cloud Dependency",
  "Notes Stored Locally",
  "Highlights Stored Locally",
  "Bookmarks Stored Locally",
  "Reading Statistics Stored Locally",
  "User Controls Their Own Data",
];

// Staggered animation for features
const featureContainer = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.04, delayChildren: 0.1 },
  },
};

const featureRow = {
  hidden: { opacity: 0, x: -6 },
  show: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.25, ease: "easeOut" as const },
  },
};

export default function PrivacySection() {
  return (
    <motion.div
      initial={false}
      className="card-lith p-5 sm:p-6"
    >
      <div className="flex items-start gap-3 mb-4">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.4, ease: "easeOut", delay: 0.05 }}
          className="size-10 rounded-xl bg-[#7BAF8E]/10 flex items-center justify-center shrink-0"
        >
          <Shield className="size-5" style={{ color: "#7BAF8E" }} />
        </motion.div>
        <div className="min-w-0">
          <h2 className="text-[16px] font-semibold tracking-tight text-foreground">
            Your Data Stays Yours
          </h2>
          <p className="text-[13px] text-muted-foreground mt-1 leading-relaxed">
            Reading OS does not require an account and does not send your reading
            data to external servers.
          </p>
        </div>
      </div>

      {/* Feature rows — staggered entrance */}
      <motion.div
        variants={featureContainer}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5"
      >
        {PRIVACY_FEATURES.map((feature) => (
          <motion.div
            key={feature}
            variants={featureRow}
            whileHover={{ x: 4, transition: { duration: 0.2 } }}
            className="flex items-center gap-2.5 group"
          >
            <motion.div
              whileHover={{ rotate: [0, -10, 0], transition: { duration: 0.3 } }}
            >
              <CheckCircle className="size-4 shrink-0 transition-all duration-200 group-hover:scale-110" style={{ color: "#7BAF8E" }} />
            </motion.div>
            <span className="text-[13px] font-medium text-foreground/80 leading-snug transition-colors duration-200 group-hover:text-foreground">
              {feature}
            </span>
          </motion.div>
        ))}
      </motion.div>

      {/* Tagline footer */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.5, ease: "easeOut" as const }}
        className="mt-4 pt-4 border-t rounded-xl px-4 py-3 flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-3 text-center"
        style={{ borderColor: "rgba(123,175,142,0.15)", backgroundColor: "rgba(123,175,142,0.04)" }}
      >
        <motion.span
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.6 }}
          className="text-[13px] font-semibold text-foreground/90"
        >
          No account.
        </motion.span>
        <span className="hidden sm:inline text-muted-foreground/40">·</span>
        <motion.span
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.7 }}
          className="text-[13px] font-semibold text-foreground/90"
        >
          No subscription.
        </motion.span>
        <span className="hidden sm:inline text-muted-foreground/40">·</span>
        <motion.span
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.8 }}
          className="text-[13px] font-semibold text-foreground/90"
        >
          No tracking.
        </motion.span>
      </motion.div>
    </motion.div>
  );
}
