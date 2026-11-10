export default function PressableButton({ children, className = '', onClick, loading = false, ...rest }) {
  return (
    <button
      onClick={onClick}
      disabled={loading}
      className={`transition active:scale-[0.97] hover:scale-[1.01] disabled:opacity-60 ${className}`}
      {...rest}
    >
      {loading ? (
        <span className="flex items-center gap-2">
          <span className="h-4 w-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
          <span>Loading...</span>
        </span>
      ) : (
        children
      )}
    </button>
  )
}
