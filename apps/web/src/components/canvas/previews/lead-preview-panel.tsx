export default function LeadPreviewPanel({ disabled }: { disabled: boolean }) {
  return (
    <div
      className={`w-full max-w-md text-center ${disabled ? "text-gray-400" : "text-gray-500"}`}
    >
      lead preview panel
    </div>
  );
}
