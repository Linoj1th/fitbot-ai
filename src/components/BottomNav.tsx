'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Home, Utensils, Dumbbell, MessageCircle, Scale } from 'lucide-react'

const tabs = [
  { href: '/dashboard', label: 'Home', Icon: Home },
  { href: '/food', label: 'Food', Icon: Utensils },
  { href: '/exercise', label: 'Workout', Icon: Dumbbell },
  { href: '/chat', label: 'AI Chat', Icon: MessageCircle },
  { href: '/weight', label: 'Weight', Icon: Scale },
]

export default function BottomNav() {
  const pathname = usePathname()

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 z-50 safe-area-bottom">
      <div className="max-w-lg mx-auto flex">
        {tabs.map(({ href, label, Icon }) => {
          const active = pathname === href
          return (
            <Link
              key={href}
              href={href}
              className={`flex-1 flex flex-col items-center justify-center py-2 gap-0.5 min-h-[56px] transition-colors ${
                active ? 'text-emerald-600' : 'text-gray-400'
              }`}
            >
              <Icon size={20} strokeWidth={active ? 2.5 : 1.75} />
              <span className={`text-[10px] font-medium ${active ? 'text-emerald-600' : 'text-gray-400'}`}>
                {label}
              </span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
