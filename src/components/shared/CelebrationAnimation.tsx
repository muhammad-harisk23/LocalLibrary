"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

const PARTICLES = 50;
const COLORS = ["#f59e0b", "#ef4444", "#10b981", "#8b5cf6", "#f97316", "#ec4899", "#06b6d4"];
const SHAPES = ["circle", "star", "rect"] as const;

interface Particle {
  id: number;
  x: number;
  y: number;
  color: string;
  shape: string;
  size: number;
  angle: number;
  velocity: number;
  rotation: number;
}

function generateParticles(): Particle[] {
  return Array.from({ length: PARTICLES }, (_, i) => ({
    id: i,
    x: (Math.random() - 0.5) * 2,
    y: (Math.random() - 0.5) * 2,
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
    shape: SHAPES[Math.floor(Math.random() * SHAPES.length)],
    size: Math.random() * 12 + 6,
    angle: Math.random() * 360,
    velocity: Math.random() * 200 + 100,
    rotation: Math.random() * 720 - 360,
  }));
}

export default function CelebrationAnimation({ show }: { show: boolean }) {
  const [visible, setVisible] = useState(false);
  const [particles] = useState(generateParticles);

  useEffect(() => {
    if (show) {
      setVisible(true);
      const timer = setTimeout(() => setVisible(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [show]);

  if (!visible) return null;

  return (
    <AnimatePresence>
      {visible && (
        <div className="fixed inset-0 z-[100] pointer-events-none flex items-center justify-center">
          {particles.map((p) => (
            <motion.div
              key={p.id}
              className="absolute"
              initial={{ x: 0, y: 0, opacity: 1, scale: 0, rotate: 0 }}
              animate={{
                x: p.x * p.velocity,
                y: p.y * p.velocity - 100,
                opacity: [1, 1, 0],
                scale: [0, 1.2, 0.5],
                rotate: p.rotation,
              }}
              transition={{
                duration: 2.5,
                ease: "easeOut",
                delay: Math.random() * 0.3,
              }}
            >
              {p.shape === "circle" && (
                <div
                  className="rounded-full"
                  style={{
                    width: p.size,
                    height: p.size,
                    backgroundColor: p.color,
                  }}
                />
              )}
              {p.shape === "star" && (
                <svg
                  width={p.size}
                  height={p.size}
                  viewBox="0 0 24 24"
                  fill={p.color}
                >
                  <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                </svg>
              )}
              {p.shape === "rect" && (
                <div
                  style={{
                    width: p.size,
                    height: p.size * 0.6,
                    backgroundColor: p.color,
                    borderRadius: 2,
                    transform: `rotate(${p.angle}deg)`,
                  }}
                />
              )}
            </motion.div>
          ))}
          <motion.div
            className="absolute text-5xl"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: [0, 1.3, 1], opacity: [0, 1, 1] }}
            exit={{ scale: 1.5, opacity: 0 }}
            transition={{ duration: 0.6 }}
          >
            🎉
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
