import { useCallback, useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import {
  listGroupChats, createGroupChat, joinGroupChat, leaveGroupChat,
  listGroupChatMembers, listGroupChatMessages, sendGroupChatMessage,
} from '../services/groupChats'
import { useToast } from '../context/ToastContext'
import { Send, User, MessageCircle, UserPlus } from 'lucide-react'

export default function GroupChat() {
  const { id } = useParams()
  const toast = useToast()
  const [chats, setChats] = useState([])
  const [selectedChat, setSelectedChat] = useState(null)
  const [, setMembers] = useState([])
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [joined, setJoined] = useState(false)
  const [myUserId, setMyUserId] = useState(null)
  const messagesEndRef = useRef(null)

  const loadMembers = useCallback(async (groupId) => {
    try {
      const data = await listGroupChatMembers(groupId)
      setMembers(data)
    } catch {
      setMembers([])
    }
  }, [])

  const loadMessages = useCallback(async (groupId) => {
    try {
      const data = await listGroupChatMessages(groupId)
      setMessages(data)
    } catch {
      toast.error('Could not load messages')
    }
  }, [toast])

  const loadChats = useCallback(async () => {
    try {
      const data = await listGroupChats()
      setChats(data)
      if (id) {
        const found = data.find((chat) => String(chat.id) === id)
        if (found) {
          setSelectedChat(found)
          setJoined(Boolean(found.isMember))
          loadMembers(found.id)
          loadMessages(found.id)
        }
      }
    } catch {
      toast.error('Could not load community chats')
    }
  }, [id, loadMembers, loadMessages, toast])

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [])

  useEffect(() => {
    loadChats()
    try {
      const me = JSON.parse(localStorage.getItem('roadnet_user') || '{}')
      if (me?.id) setMyUserId(me.id)
    } catch {
      setMyUserId(null)
    }
  }, [loadChats])

  useEffect(() => {
    scrollToBottom()
  }, [messages, scrollToBottom])

  const createChat = async (event) => {
    event.preventDefault()
    const name = document.getElementById('new-chat-name').value
    if (!name) return
    try {
      const created = await createGroupChat({ name, description: '', city: '' })
      setChats((current) => [created, ...current])
      setSelectedChat(created)
      setJoined(true)
      document.getElementById('new-chat-name').value = ''
      loadMembers(created.id)
      loadMessages(created.id)
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not create community chat')
    }
  }

  const handleJoin = async () => {
    if (!selectedChat) return
    try {
      await joinGroupChat(selectedChat.id)
      setJoined(true)
      loadMembers(selectedChat.id)
      toast.success('Joined community chat')
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not join chat')
    }
  }

  const handleLeave = async () => {
    if (!selectedChat) return
    try {
      await leaveGroupChat(selectedChat.id)
      setJoined(false)
      toast.success('Left community chat')
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not leave chat')
    }
  }

  const sendMessage = async (event) => {
    event.preventDefault()
    if (!input.trim() || !selectedChat) return
    setSending(true)
    try {
      const created = await sendGroupChatMessage(selectedChat.id, input)
      setMessages((current) => [...current, created])
      setInput('')
      scrollToBottom()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not send message')
    } finally {
      setSending(false)
    }
  }

  const isMyMessage = (message) => message.senderId === myUserId

  const formatTime = (iso) => {
    if (!iso) return ''
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  const msgClass = (isMine) =>
    'max-w-full rounded-2xl px-4 py-2.5 shadow-sm ' + (
      isMine
        ? 'rounded-br-md bg-[color:var(--c-bubble-out-bg)] text-[color:var(--c-bubble-out-ink)]'
        : 'rounded-bl-md border border-[color:var(--c-bubble-in-border)] bg-[color:var(--c-bubble-in-bg)] text-[color:var(--c-bubble-in-ink)]'
    )

  if (!selectedChat) {
    return (
      <div className="px-msg-surface flex h-full min-h-0 w-full flex-col overflow-hidden bg-white dark:bg-slate-950">
        <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
          <aside className="flex w-full shrink-0 flex-col border-b border-[color:var(--c-border)] bg-white dark:border-slate-800 dark:bg-slate-950 lg:w-80 lg:border-b-0 lg:border-r xl:w-96">
            <div className="border-b border-[color:var(--c-border)] px-5 py-4">
              <h2 className="px-msg-heading text-xl font-semibold text-slate-900 dark:text-white">Community Chats</h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Community group conversations</p>
            </div>
            <div className="rd-msg-scroll flex-1 overflow-y-auto p-4">
              <button
                type="button"
                onClick={() => {
                  const name = document.getElementById('new-chat-name').value
                  if (!name) return
                  const form = document.getElementById('create-chat-form')
                  form.dispatchEvent(new Event('submit', { bubbles: true }))
                }}
                className="mb-3 flex w-full items-center justify-center gap-2 rounded-2xl border border-[color:var(--c-border)] bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-[color:var(--c-crimson)] hover:text-[color:var(--c-crimson)] dark:bg-white/5 dark:text-slate-200"
              >
                <UserPlus className="h-4 w-4" /> New Community Chat
              </button>
              <form onSubmit={createChat} id="create-chat-form" className="mb-4 flex gap-2">
                <input
                  id="new-chat-name"
                  type="text"
                  placeholder="Community name"
                  className="rd-msg-input px-msg-input min-w-0 flex-1 px-4 py-2.5 text-sm"
                />
                <button
                  type="submit"
                  className="rd-msg-btn rd-msg-btn-primary shrink-0 px-4 text-sm"
                >
                  Create
                </button>
              </form>
              {chats.length === 0 ? (
                <p className="px-2 py-10 text-center text-sm text-slate-500">No community chats yet — create one above.</p>
              ) : (
                <div className="space-y-1.5">
                  {chats.map((chat) => (
                    <ChatItem
                      key={chat.id}
                      chat={chat}
                      selected={selectedChat?.id === chat.id}
                      onSelect={() => {
                        setSelectedChat(chat)
                        setJoined(Boolean(chat.isMember))
                        loadMembers(chat.id)
                        loadMessages(chat.id)
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          </aside>
          <div className="rd-msg-panel hidden flex-1 items-center justify-center p-6 lg:flex">
            <div className="rd-msg-card w-full max-w-sm p-8 text-center">
              <span className="rd-msg-blush mx-auto flex h-14 w-14 items-center justify-center rounded-2xl text-[color:var(--c-crimson)]">
                <MessageCircle className="h-6 w-6" />
              </span>
              <h3 className="px-msg-heading mt-4 text-lg font-semibold text-slate-900 dark:text-white">Select a community chat</h3>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Choose a conversation on the left to start messaging.</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="px-msg-surface flex h-full min-h-0 w-full flex-col overflow-hidden bg-white dark:bg-slate-950">
      <div className="flex min-h-[72px] shrink-0 items-center justify-between gap-3 border-b border-[color:var(--c-border)] bg-white px-4 py-3 sm:px-6 dark:bg-slate-950">
        <div className="flex min-w-0 items-center gap-3">
          <div className="rd-msg-blush flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-[color:var(--c-crimson)]">
            <MessageCircle className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="px-msg-heading truncate text-base font-semibold text-slate-900 dark:text-white">{selectedChat.name}</p>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <span className={`h-1.5 w-1.5 rounded-full ${joined ? 'bg-emerald-500' : 'bg-slate-300'}`} />
              {joined ? 'Member' : 'Not a member'} · {selectedChat.city || 'Community'}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {joined ? (
            <button
              type="button"
              onClick={handleLeave}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[color:var(--c-border)] bg-white text-slate-600 transition hover:border-[color:var(--c-crimson)] hover:text-[color:var(--c-crimson)] dark:bg-white/5 dark:text-slate-200"
              title="Leave group"
              aria-label="Leave group"
            >
              <User className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleJoin}
              className="flex h-10 items-center gap-2 rounded-full bg-[color:var(--c-crimson)] px-4 text-sm font-semibold text-white transition hover:bg-[color:var(--c-crimson-hover)]"
              title="Join group"
              aria-label="Join group"
            >
              <UserPlus className="h-4 w-4" />
              <span className="hidden sm:inline">Join</span>
            </button>
          )}
        </div>
      </div>

      <div
        ref={messagesEndRef}
        className="rd-msg-panel flex-1 overflow-y-auto overflow-x-hidden px-4 py-5 sm:px-6"
        data-px-reveal
      >
        {messages.length === 0 ? (
          <div className="flex h-full items-center justify-center">
            <div className="rd-msg-card w-full max-w-sm p-8 text-center">
              <span className="rd-msg-blush mx-auto flex h-14 w-14 items-center justify-center rounded-2xl text-[color:var(--c-crimson)]">
                <MessageCircle className="h-6 w-6" />
              </span>
              <h3 className="px-msg-heading mt-4 text-lg font-semibold text-slate-900 dark:text-white">No messages yet</h3>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Start the conversation — say hello to the group.</p>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {messages.map((message) => {
              const isMine = isMyMessage(message)
              return (
                <div key={message.id} className={`px-msg-rise flex w-full max-w-[80%] flex-col ${isMine ? 'ml-auto items-end' : 'mr-auto items-start'}`}>
                  <div className={msgClass(isMine)}>
                    <p className="whitespace-pre-wrap text-sm leading-[1.55]">{message.content}</p>
                    <p className={`mt-1 text-[10px] ${isMine ? 'text-white/70' : 'text-slate-400 dark:text-slate-500'}`}>
                      {formatTime(message.createdAt)}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      <div className="shrink-0 border-t border-[color:var(--c-border)] bg-white p-3 sm:p-4 dark:bg-slate-950">
        <form onSubmit={sendMessage} className="flex items-end gap-2">
          <input
            type="text"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Type a message..."
            disabled={sending}
            className="rd-msg-input px-msg-input min-w-0 flex-1 px-4 py-2.5 text-sm"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="rd-msg-btn rd-msg-btn-primary h-11 w-11 shrink-0 p-0"
            aria-label="Send message"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  )
}

function ChatItem({ chat, selected, onSelect }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`rd-msg-focus flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition ${
        selected ? 'rd-msg-conv-active' : 'hover:bg-[color:var(--c-hover)]'
      }`}
    >
      <span className="rd-msg-blush flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[color:var(--c-crimson)]">
        <MessageCircle className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-slate-900 dark:text-white">{chat.name}</span>
        <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">{chat.memberCount || 0} members</span>
      </span>
    </button>
  )
}
