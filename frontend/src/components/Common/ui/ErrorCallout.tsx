export function ErrorCallout({ message }: { message: string }) {
  return (
    <div role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded px-3 py-2">
      {message}
    </div>
  );
}
