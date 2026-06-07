"use client";

import { motion } from "framer-motion";
import { BookOpen, Zap, WifiOff } from "lucide-react";

const FEATURES = [
  { icon: BookOpen, text: "Offline Library" },
  { icon: Zap, text: "Instant Access" },
  { icon: WifiOff, text: "No Internet Required" },
];

// Staggered entrance for offline features
const featureContainer = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.08, delayChildren: 0.15 },
  },
};

const featureItem = {
  hidden: { opacity: 0, y: 8 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.3, ease: "easeOut" as const },
  },
};

// Pulse animation for the Zap icon
const zapPulse = {
  animate: {
    scale: [1, 1.15, 1],
    transition: {
      duration: 1.5,
      repeat: Infinity,
      repeatDelay: 4,
      ease: "easeInOut" as const,
    },
  },
};

export default function OfflineSection() {
  return (
    <motion.div
      initial={false}
      className="card-lith p-5 sm:p-6"
    >
      <div className="flex items-start gap-3 mb-4">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.4, ease: "easeOut", delay: 0.1 }}
          className="size-10 rounded-xl bg-[#7BAF8E]/10 flex items-center justify-center shrink-0"
        >
          <WifiOff className="size-5" style={{ color: "#7BAF8E" }} />
        </motion.div>
        <div className="min-w-0">
          <h2 className="text-[16px] font-semibold tracking-tight text-foreground">
            Read Anywhere
          </h2>
          <p className="text-[13px] text-muted-foreground mt-1 leading-relaxed">
            Your books remain available even without internet access.
            Reading OS stores everything on your device so your library is always
            available.
          </p>
        </div>
      </div>

      {/* Feature cards — staggered entrance */}
      <motion.div
        variants={featureContainer}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 sm:grid-cols-3 gap-2.5"
      >
        {FEATURES.map((feature, i) => (
          <motion.div
            key={feature.text}
            variants={featureItem}
            whileHover={{
              y: -3,
              boxShadow: "0 4px 12px rgba(123,175,142,0.15)",
              transition: { duration: 0.2 },
            }}
            className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 transition-shadow duration-200 group cursor-default"
            style={{ backgroundColor: "rgba(123,175,142,0.06)" }}
          >
            <motion.div
              animate={i === 1 ? zapPulse.animate : undefined}
              className="shrink-0"
            >
              <feature.icon className="size-4 transition-transform duration-200 group-hover:scale-110" style={{ color: "#7BAF8E" }} />
            </motion.div>
            <span className="text-[12px] font-semibold text-foreground/80 transition-colors duration-200 group-hover:text-foreground">
              {feature.text}
            </span>
          </motion.div>
        ))}
      </motion.div>
    </motion.div>
  );
}
