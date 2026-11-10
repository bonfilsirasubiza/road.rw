export default function SectionCard({ children, className = '', as: Tag = 'section', ...rest }) {
  return (
    <Tag
      className={`rounded-portal-card bg-portal-surface p-4 shadow-portal-sm ring-1 ring-slate-200/70 dark:bg-portal-surface-dark dark:ring-portal-line-dark ${className}`}
      {...rest}
    >
      {children}
    </Tag>
  )
}
