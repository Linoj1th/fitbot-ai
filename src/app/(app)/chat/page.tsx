'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { ChatMessage } from '@/types'

const SUGGESTIONS = [
  'I ate 2 eggs and 1 cup rice',
  'Walking 30 minutes',
  'Cycling 45 min medium pace',
  'Today status',
  'I had milk tea and banana',
]

export default function ChatPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [isDemoMode, setIsDemoMode] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  const supabase = createClient()

  const loadMessages = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { data } = await supabase
      .from('chat_messages')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: true })
      .limit(50)

    setMessages(data ?? [])
  }, [supabase])

  useEffect(() => { loadMessages() }, [loadMessages])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function sendMessage(text: string) {
    if (!text.trim() || loading) return
    setLoading(true)
    setInput('')

    // Optimistic UI: show user message immediately
    const tempId = Date.now().toString()
    const tempMsg: ChatMessage = {
      id: tempId,
      user_id: '',
      role: 'user',
      content: text,
      created_at: new Date().toISOString(),
    }
    setMessages(prev => [...prev, tempMsg])

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text }),
      })

      const data = await res.json()
      if (data.demo) setIsDemoMode(true)

      const botMsg: ChatMessage = {
        id: Date.now().toString() + '-bot',
        user_id: '',
        role: 'assistant',
        content: data.reply,
        created_at: new Date().toISOString(),
      }
      setMessages(prev => [...prev, botMsg])
    } catch {
      setMessages(prev => [...prev, {
        id: Date.now().toString() + '-err',
        user_id: '',
        role: 'assistant',
        content: 'Something went wrong. Please try again.',
        created_at: new Date().toISOString(),
      }])
    } finally {
      setLoading(false)
    }
  }

  async function clearChat() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    await supabase.from('chat_messages').delete().eq('user_id', user.id)
    setMessages([])
  }

  return (
    <div className="flex flex-col h-screen max-h-screen">
      {/* Header */}
      <div className="flex items-center justify-between px-4 pt-6 pb-3 bg-white border-b border-gray-100">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-emerald-500 rounded-full flex items-center justify-center text-white text-xl">
            🤖
          </div>
          <div>
            <p className="font-bold text-gray-900">FitBot AI</p>
            {isDemoMode ? (
              <p className="text-xs text-amber-500">Demo mode — no API key</p>
            ) : (
              <p className="text-xs text-emerald-500">● Online</p>
            )}
          </div>
        </div>
        {messages.length > 0 && (
          <button onClick={clearChat} className="text-xs text-gray-400 px-3 py-1 rounded-lg bg-gray-50">
            Clear
          </button>
        )}
      </div>

      {/* Demo mode banner */}
      {isDemoMode && (
        <div className="mx-4 mt-2 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
          <p className="text-xs text-amber-700">
            🔑 Add <code className="bg-amber-100 px-1 rounded">OPENROUTER_API_KEY</code> to <code className="bg-amber-100 px-1 rounded">.env.local</code> for real AI.
          </p>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 pb-6" style={{ paddingBottom: '160px' }}>
        {messages.length === 0 && (
          <div className="text-center py-8">
            <p className="text-4xl mb-3">🤖</p>
            <p className="font-semibold text-gray-700">Hey! I&apos;m FitBot</p>
            <p className="text-sm text-gray-400 mt-1">Tell me what you ate or what exercise you did.</p>
          </div>
        )}

        {messages.map(msg => (
          <div
            key={msg.id}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {msg.role === 'assistant' && (
              <div className="w-7 h-7 bg-emerald-100 rounded-full flex items-center justify-center mr-2 mt-0.5 flex-shrink-0">
                <span className="text-sm">🤖</span>
              </div>
            )}
            <div
              className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-emerald-500 text-white rounded-br-sm'
                  : 'bg-white text-gray-800 shadow-sm border border-gray-100 rounded-bl-sm'
              }`}
            >
              {msg.content}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="w-7 h-7 bg-emerald-100 rounded-full flex items-center justify-center mr-2 flex-shrink-0">
              <span className="text-sm">🤖</span>
            </div>
            <div className="bg-white border border-gray-100 shadow-sm rounded-2xl rounded-bl-sm px-4 py-3">
              <div className="flex gap-1">
                <span className="w-2 h-2 bg-gray-300 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-2 h-2 bg-gray-300 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-2 h-2 bg-gray-300 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input area fixed at bottom */}
      <div className="fixed bottom-14 left-0 right-0 bg-white border-t border-gray-100 px-4 pb-2 pt-2 max-w-lg mx-auto">
        {/* Suggestions */}
        {messages.length === 0 && (
          <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
            {SUGGESTIONS.map(s => (
              <button
                key={s}
                onClick={() => sendMessage(s)}
                className="flex-shrink-0 text-xs bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-full border border-emerald-100 whitespace-nowrap"
              >
                {s}
              </button>
            ))}
          </div>
        )}

        <div className="flex gap-2 items-end">
          <textarea
            className="flex-1 border border-gray-200 rounded-2xl px-4 py-3 text-sm resize-none outline-none focus:ring-2 focus:ring-emerald-400 focus:border-transparent max-h-32"
            placeholder="Tell me what you ate or did..."
            rows={1}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                sendMessage(input)
              }
            }}
          />
          <button
            onClick={() => sendMessage(input)}
            disabled={!input.trim() || loading}
            className="w-11 h-11 bg-emerald-500 rounded-2xl flex items-center justify-center text-white disabled:opacity-40 flex-shrink-0"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M22 2L11 13M22 2L15 22L11 13L2 9L22 2Z" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  )
}
