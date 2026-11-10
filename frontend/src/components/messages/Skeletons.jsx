/**
 * Loading placeholders for the conversation list and the thread. Shimmering
 * blocks mirror the final layout so nothing shifts when the data arrives.
 */
export function ConversationRowSkeleton() {
  return (
    <div className="flex items-center gap-3 px-3 py-3" aria-hidden="true">
      <div className="rd-msg-skeleton h-12 w-12 rounded-full" />
      <div className="min-w-0 flex-1 space-y-2">
        <div className="rd-msg-skeleton h-3.5 w-32" />
        <div className="rd-msg-skeleton h-3 w-48" />
      </div>
    </div>
  )
}

export function ConversationListSkeleton({ rows = 5 }) {
  return (
    <div className="space-y-1" role="status" aria-label="Loading conversations">
      {Array.from({ length: rows }).map((_, i) => (
        <ConversationRowSkeleton key={i} />
      ))}
    </div>
  )
}

export function ThreadSkeleton() {
  return (
    <div className="space-y-4 p-4" aria-hidden="true">
      <div className="rd-msg-skeleton h-8 w-40 self-start rounded-full" />
      <div className="rd-msg-skeleton ml-auto h-14 w-56 rounded-2xl" />
      <div className="rd-msg-skeleton h-14 w-64 rounded-2xl" />
      <div className="rd-msg-skeleton ml-auto h-10 w-40 rounded-2xl" />
      <div className="rd-msg-skeleton h-20 w-60 rounded-2xl" />
    </div>
  )
}
