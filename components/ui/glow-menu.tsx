"use client"

import * as React from "react"
import Link from "next/link"
import { motion, type Transition } from "framer-motion"
import type { LucideIcon } from "lucide-react"
import { cn } from "@/lib/cn"

interface MenuItem {
  icon: LucideIcon | React.FC
  label: string
  href: string
  gradient: string
  iconColor: string
}

interface MenuBarProps {
  items: MenuItem[]
  activeItem?: string
  onItemClick?: (label: string) => void
  className?: string
}

const itemVariants = {
  initial: { rotateX: 0, opacity: 1 },
  hover: { rotateX: -90, opacity: 0 },
}

const backVariants = {
  initial: { rotateX: 90, opacity: 0 },
  hover: { rotateX: 0, opacity: 1 },
}

const glowVariants = {
  initial: { opacity: 0, scale: 0.8 },
  hover: {
    opacity: 1,
    scale: 2,
    transition: {
      opacity: { duration: 0.5, ease: [0.4, 0, 0.2, 1] },
      scale: { duration: 0.5, type: "spring", stiffness: 300, damping: 25 },
    },
  },
}

const navGlowVariants = {
  initial: { opacity: 0 },
  hover: {
    opacity: 1,
    transition: {
      duration: 0.5,
      ease: [0.4, 0, 0.2, 1],
    },
  },
}

const sharedTransition: Transition = {
  type: "spring",
  stiffness: 100,
  damping: 20,
  duration: 0.5,
}

export function MenuBar({ className, items, activeItem, onItemClick }: MenuBarProps) {
  const isDarkTheme = false

  return (
    <motion.nav
      className={cn(
        "p-2 rounded-2xl bg-white/80 backdrop-blur-lg border border-[#e7e0d5] shadow-lg relative overflow-hidden",
        className,
      )}
      initial="initial"
      whileHover="hover"
    >
      <motion.div
        className="absolute -inset-2 rounded-3xl z-0 pointer-events-none"
        style={{
          background: isDarkTheme
            ? "radial-gradient(circle, rgba(59,130,246,0.3) 0%, rgba(147,51,234,0.2) 50%, rgba(239,68,68,0) 100%)"
            : "radial-gradient(circle, rgba(59,130,246,0.2) 0%, rgba(147,51,234,0.15) 50%, rgba(239,68,68,0) 100%)",
        }}
        variants={navGlowVariants as never}
      />
      <ul className="flex items-center gap-2 relative z-10">
        {items.map((item) => {
          const Icon = item.icon
          const isActive = item.label === activeItem

          return (
            <motion.li key={item.label} className="relative">
              <Link
                href={item.href}
                onClick={() => onItemClick?.(item.label)}
                className="block w-full"
              >
                <motion.div
                  className="block rounded-xl overflow-visible group relative"
                  style={{ perspective: "600px" }}
                  whileHover="hover"
                  initial="initial"
                >
                  <motion.div
                    className="absolute inset-0 z-0 pointer-events-none"
                    variants={glowVariants as never}
                    animate={isActive ? "hover" : "initial"}
                    style={{
                      background: item.gradient,
                      opacity: isActive ? 1 : 0,
                      borderRadius: "16px",
                    }}
                  />
                  <motion.div
                    className={cn(
                      "flex items-center gap-2 px-4 py-2 relative z-10 bg-transparent transition-colors rounded-xl",
                      isActive
                        ? "text-[#1c1e1d]"
                        : "text-[#565b58] group-hover:text-[#1c1e1d]",
                    )}
                    variants={itemVariants}
                    transition={sharedTransition}
                    style={{
                      transformStyle: "preserve-3d",
                      transformOrigin: "center bottom",
                    }}
                  >
                    <span
                      className={cn(
                        "transition-colors duration-300",
                        isActive ? item.iconColor : "text-[#1c1e1d]",
                        `group-hover:${item.iconColor}`,
                      )}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <span>{item.label}</span>
                  </motion.div>
                  <motion.div
                    className={cn(
                      "flex items-center gap-2 px-4 py-2 absolute inset-0 z-10 bg-transparent transition-colors rounded-xl",
                      isActive
                        ? "text-[#1c1e1d]"
                        : "text-[#565b58] group-hover:text-[#1c1e1d]",
                    )}
                    variants={backVariants}
                    transition={sharedTransition}
                    style={{
                      transformStyle: "preserve-3d",
                      transformOrigin: "center top",
                      rotateX: 90,
                    }}
                  >
                    <span
                      className={cn(
                        "transition-colors duration-300",
                        isActive ? item.iconColor : "text-[#1c1e1d]",
                        `group-hover:${item.iconColor}`,
                      )}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <span>{item.label}</span>
                  </motion.div>
                </motion.div>
              </Link>
            </motion.li>
          )
        })}
      </ul>
    </motion.nav>
  )
}
