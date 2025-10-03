export function EmptyState({ title = 'Nothing here yet.', subtitle }: { title?: string; subtitle?: string }) {
  return (
    <div className="text-center text-sm text-gray-500 py-4">
      <div className="font-medium text-gray-600">{title}</div>
      {subtitle ? <div className="text-gray-500">{subtitle}</div> : null}
    </div>
  );
}
