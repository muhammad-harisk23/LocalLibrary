"use client";

import { motion } from "framer-motion";
import { Download, WifiOff, UserCheck, Database, BookOpen, Highlighter, BookmarkCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useInstallPrompt } from "./useInstallPrompt";

const FEATURES = [
  { icon: WifiOff, text: "Works Offline" },
  { icon: UserCheck, text: "No Login Required" },
  { icon: Database, text: "100% Local Storage" },
  { icon: BookOpen, text: "Fast PDF Reading" },
  { icon: Highlighter, text: "Notes & Highlights" },
  { icon: BookmarkCheck, text: "Install Like a Native App" },
];

// Staggered container for feature items
const featureContainer = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.05, delayChildren: 0.15 },
  },
};

const featureItem = {
  hidden: { opacity: 0, y: 6 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.3, ease: "easeOut" as const },
  },
};

export default function InstallBanner() {
  const { canInstall, triggerInstall, supportsNativePrompt } = useInstallPrompt();

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className="card-lith overflow-hidden"
    >
      <div className="p-5 sm:p-6">
        {/* Header */}
        <div className="flex items-start gap-3 mb-4">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.4, ease: "easeOut", delay: 0.1 }}
            className="size-10 rounded-xl bg-[#7BAF8E]/10 flex items-center justify-center shrink-0"
          >
            <motion.div
              animate={{
                y: [0, -3, 0],
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                repeatDelay: 3,
                ease: "easeInOut",
              }}
            >
              <Download className="size-5" style={{ color: "#7BAF8E" }} />
            </motion.div>
          </motion.div>
          <div className="min-w-0">
            <h2 className="text-[16px] font-semibold tracking-tight text-foreground">
              Install Reading OS
            </h2>
            <p className="text-[13px] text-muted-foreground mt-0.5">
              Your private offline reading companion.
            </p>
          </div>
        </div>

        {/* Feature grid — staggered entrance */}
        <motion.div
          variants={featureContainer}
          initial="hidden"
          animate="show"
          className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2.5 mb-5"
        >
          {FEATURES.map((feature) => (
            <motion.div
              key={feature.text}
              variants={featureItem}
              whileHover={{ x: 3, transition: { duration: 0.2 } }}
              className="flex items-center gap-2 group"
            >
              <feature.icon className="size-3.5 shrink-0 transition-transform duration-200 group-hover:scale-110" style={{ color: "#7BAF8E" }} />
              <span className="text-[12px] font-medium text-foreground/80 leading-tight transition-colors duration-200 group-hover:text-foreground">
                {feature.text}
              </span>
            </motion.div>
          ))}
        </motion.div>

        {/* Install button — native prompt or manual guide */}
        <motion.div
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.98 }}
          transition={{ type: "spring", stiffness: 400, damping: 17 }}
        >
          {canInstall && supportsNativePrompt ? (
            <Button
              onClick={triggerInstall}
              className="w-full h-10 text-[14px] font-semibold rounded-xl cursor-pointer"
            >
              <Download className="size-4" />
              Install App
            </Button>
          ) : (
            <div className="text-center space-y-2">
              <Button
                onClick={() => {
                  // Fallback: guide the user manually
                  const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
                  if (isIos) {
                    toast("Tap the Share button → Add to Home Screen", {
                      description: "Safari's share menu has the install option.",
                      duration: 6000,
                    });
                  } else {
                    toast("Open browser menu → Add to Home Screen", {
                      description: "Chrome/Edge menu has the install option.",
                      duration: 6000,
                    });
                  }
                }}
                className="w-full h-10 text-[14px] font-semibold rounded-xl cursor-pointer"
                variant="secondary"
              >
                <Download className="size-4" />
                Add to Home Screen
              </Button>
              <p className="text-[11px] text-muted-foreground/60 leading-relaxed">
                Use your browser menu to install this app for offline access.
              </p>
            </div>
          )}
        </motion.div>

        {/* Dismiss note */}
        <p className="text-[11px] text-muted-foreground/50 text-center mt-3">
          Installs instantly — no app store required
        </p>
      </div>
    </motion.div>
  );
}
