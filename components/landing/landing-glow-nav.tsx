"use client"

import { usePathname } from "next/navigation"
import { Briefcase, Home, Search, Wrench } from "lucide-react"
import { MenuBar } from "@/components/ui/glow-menu"

const menuItems = [
  {
    icon: Home,
    label: "Home",
    href: "/",
    gradient:
      "radial-gradient(circle, rgba(34,82,76,0.15) 0%, rgba(34,82,76,0.06) 50%, rgba(34,82,76,0) 100%)",
    iconColor: "text-[#22524c]",
  },
  {
    icon: Search,
    label: "Find help",
    href: "/search",
    gradient:
      "radial-gradient(circle, rgba(59,130,246,0.15) 0%, rgba(37,99,235,0.06) 50%, rgba(29,78,216,0) 100%)",
    iconColor: "text-blue-600",
  },
  {
    icon: Briefcase,
    label: "Post a job",
    href: "/post-job",
    gradient:
      "radial-gradient(circle, rgba(249,115,22,0.15) 0%, rgba(234,88,12,0.06) 50%, rgba(194,65,12,0) 100%)",
    iconColor: "text-orange-500",
  },
  {
    icon: Wrench,
    label: "Offer services",
    href: "/provide/apply",
    gradient:
      "radial-gradient(circle, rgba(34,197,94,0.15) 0%, rgba(22,163,74,0.06) 50%, rgba(21,128,61,0) 100%)",
    iconColor: "text-green-600",
  },
]

export function LandingGlowNav() {
  const pathname = usePathname()
  const active =
    menuItems.find((item) => (item.href === "/" ? pathname === "/" : pathname.startsWith(item.href)))?.label ??
    "Home"

  return <MenuBar items={menuItems} activeItem={active} className="border-[#e7e0d5] bg-[#fffcf7]/90" />
}
