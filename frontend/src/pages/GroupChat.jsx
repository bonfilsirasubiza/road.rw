import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  listGroupChats, createGroupChat, joinGroupChat, leaveGroupChat,
  listGroupChatMembers, listGroupChatMessages, sendGroupChatMessage,
} from '../api/groupChats'
import { useToast } from '../context/ToastContext'
import { Send, ChevronLeft, User, ShieldCheck, MessageCircle, UserPlus } from 'lucide-react'

export default function GroupChat() {
  const { id } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const [chats, setChats] = useState([])
  const [selectedChat, setSelectedChat] = useState(null)
  const [members, setMembers] = useState([])
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [joined, setJoined] = useState(false)
  const [myUserId, setMyUserId] = useState(null)
  const messagesEndRef = useRef(null)

  useEffect(() => {
    loadChats()
    const me = JSON.parse(localStorage.getItem('roadnet_user') || '{}')
    if (me?.id) setMyUserId(me.id)
  }, [])

  const loadChats = async () => {
    try {
      const data = await listGroupChats()
      setChats(data)
      if (id) {
        const found = data.find(c => String(c.id) === id)
        if (found) {
          setSelectedChat(found)
          setJoined(found.isMember)
          loadMembers(found.id)
          loadMessages(found.id)
        }
      }
    } catch (e) {
      toast.error('Could not load community chats')
    }
  }

  const loadMembers = async (groupId) => {
    try {
      const data = await listGroupChatMembers(groupId)
      setMembers(data)
    } catch (e) {
      // non-fatal
    }
  }

  const loadMessages = async (groupId) => {
    try {
      const data = await listGroupChatMessages(groupId)
      setMessages(data)
    } catch (e) {
      toast.error('Could not load messages')
    }
  }

  const createChat = async (e) => {
    e.preventDefault()
    const name = document.getElementById('new-chat-name').value
    if (!name) return
    try {
      const created = await createGroupChat({ name, description: '', city: '' })
      setChats([created, ...chats])
      setSelectedChat(created)
      setJoined(true)
      document.getElementById('new-chat-name').value = ''
      loadMembers(created.id)
      loadMessages(created.id)
    } catch (e) {
      toast.error(e.response?.data?.message || 'Could not create community chat')
    }
  }

  const handleJoin = async () => {
    if (!selectedChat) return
    try {
      await joinGroupChat(selectedChat.id)
      setJoined(true)
      loadMembers(selectedChat.id)
      toast.success('Joined community chat')
    } catch (e) {
      toast.error(e.response?.data?.message || 'Could not join chat')
    }
  }

  const handleLeave = async () => {
    if (!selectedChat) return
    try {
      await leaveGroupChat(selectedChat.id)
      setJoined(false)
      toast.success('Left community chat')
    } catch (e) {
      toast.error(e.response?.data?.message || 'Could not leave chat')
    }
  }

  const sendMessage = async (e) => {
    e.preventDefault()
    if (!input.trim() || !selectedChat) return
    setSending(true)
    try {
      const created = await sendGroupChatMessage(selectedChat.id, input)
      setMessages([...messages, created])
      setInput('')
      scrollToBottom()
    } catch (e) {
      toast.error(e.response?.data?.message || 'Could not send message')
    } finally {
      setSending(false)
    }
  }

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const isMyMessage = (msg) => msg.senderId === myUserId

  const formatTime = (iso) => {
    if (!iso) return ''
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  const msgClass = (isMine) =>
    'max-w-[80%] rounded-2xl p-3 ' + (isMine ? 'bg-primary text-white' : 'bg-slate-100 text-slate-900 dark:bg-white/10 dark:text-white')

  if (!selectedChat) {
    return (
      <div className="flex h-screen overflow-hidden bg-slate-50 dark:bg-slate-950">
        <div className="hidden w-80 flex-shrink-0 flex-col border-r border-slate-200 dark:border-slate-800 lg:flex">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Community Chats</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Community group conversations</p>
          </div>
          <div className="flex-1 overflow-y-auto p-3">
            <button
              onClick={() => {
                const name = document.getElementById('new-chat-name').value
                if (!name) return
                const el = document.getElementById('create-chat-form')
                el.dispatchEvent(new Event('submit', { bubbles: true }))
              }}
              className="w-full mb-3 inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm ring-1 ring-slate-200 transition hover:bg-slate-100 dark:bg-white/10 dark:text-slate-200 dark:ring-slate-800 dark:hover:bg-white/5"
            >
              <UserPlus className="h-4 w-4" /> New Community Chat
            </button>
            <form onSubmit={createChat} id="create-chat-form" className="mb-4 flex gap-2">
              <input
                id="new-chat-name"
                type="text"
                placeholder="Community name"
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 dark:bg-white/10 dark:text-white dark:border-slate-700 focus:ring-2 focus:ring-primary/50 focus:border-transparent outline-none"
              />
              <button
                type="submit"
                className="rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white transition hover:bg-primary/90 dark:bg-primary dark:hover:bg-primary/90"
              >
                Create
              </button>
            </form>
            <div className="space-y-2">
              {chats.map((chat) => (
                <ChatItem
                  key={chat.id}
                  chat={chat}
                  selected={selectedChat?.id === chat.id}
                  onSelect={() => {
                    setSelectedChat(chat)
                    setJoined(chat.isMember)
                    loadMembers(chat.id)
                    loadMessages(chat.id)
                  }}
                />
              ))}
            </div>
          </div>
          <div className="flex h-screen flex-col items-center justify-center text-slate-500">
            <MessageCircle className="h-12 w-12 mb-3" />
            <p>Select a community chat to start messaging</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-screen overflow-hidden bg-white dark:bg-slate-950">
      <div className="h-16 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between px-6 bg-white dark:bg-slate-900">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 shrink-0 rounded-full bg-primary/10 flex items-center justify-center text-primary">
            <MessageCircle className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-slate-900 dark:text-white">{selectedChat.name}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {joined ? 'Member' : 'Not a member'} · {selectedChat.city || 'Community'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {joined ? (
            <button
              onClick={handleLeave}
              className="h-10 w-10 rounded-full border border-slate-200 px-3 text-slate-600 hover:bg-slate-50 dark:bg-white/10 dark:text-slate-200 dark:border-slate-700 dark:hover:bg-white/5"
              title="Leave group"
            >
              <User className="h-5 w-5" />
            </button>
          ) : (
            <button
              onClick={handleJoin}
              className="h-10 w-10 rounded-full bg-primary px-3 text-white hover:bg-primary/90 dark:bg-primary dark:hover:bg-primary/90"
              title="Join group"
            >
              <UserPlus className="h-5 w-5" />
            </button>
          )}
        </div>
      </div>

      <div
        ref={messagesEndRef}
        className="flex-1 overflow-y-auto overflow-x-hidden bg-white dark:bg-slate-950 p-4"
      >
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-slate-500">
            <MessageCircle className="h-12 w-12 mb-3" />
            <p>No messages yet. Start the conversation!</p>
          </div>
        )}
        {messages.map(function(msg) {
          const isMine = msg.senderId === myUserId
          return (
            <div
              key={msg.id}
              className={
                isMyMessage(msg)
                  ? 'flex w-full max-w-[80%] justify-end ml-auto mb-3'
                  : 'flex w-full max-w-[80%] justify-start mr-auto mb-3'
              }
            >
              <div className={msgClass(isMyMessage(msg))}>
                <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                <p className="text-[10px] text-slate-400 dark:text-slate-600 mt-1 text-right">
                  {formatTime(msg.createdAt)}
                </p>
              </div>
            </div>
          )
        })}
      </div>

      <div className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <form onSubmit={sendMessage} className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type a message..."
            disabled={sending}
            className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-900 dark:bg-white/10 dark:text-white dark:border-slate-700 focus:ring-2 focus:ring-primary/50 focus:border-transparent outline-none"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary/90 disabled:opacity-50 dark:bg-primary dark:hover:bg-primary/90"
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
      key={chat.id}
      onClick={onSelect}
      className={
        selected
          ? 'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm bg-primary text-white ring-1 ring-primary'
          : 'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm bg-white text-slate-700 hover:bg-slate-50 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10'
      }
    >
      <div className="h-9 w-9 shrink-0 rounded-full bg-primary/10 flex items-center justify-center text-primary">
        <MessageCircle className="h-5 w-5" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{chat.name}</p>
        <p className="text-xs text-slate-500">{chat.memberCount || 0} members</p>
      </div>
    </button>
  )
}
