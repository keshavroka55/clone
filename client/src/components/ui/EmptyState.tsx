// src/components/ui/EmptyState.tsx

interface EmptyStateProps {
  message: string;
  subtext?: string;
}

export default function EmptyState({ message, subtext }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="text-5xl mb-3">📋</div>
      <p className="text-gray-600 font-medium">{message}</p>
      {subtext && <p className="text-gray-400 text-sm mt-1">{subtext}</p>}
    </div>
  );
}