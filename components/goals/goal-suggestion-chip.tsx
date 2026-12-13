interface GoalSuggestionChipProps {
  label: string;
  isSelected: boolean;
  onClick: () => void;
  disabled?: boolean;
}

export function GoalSuggestionChip({
  label,
  isSelected,
  onClick,
  disabled = false,
}: GoalSuggestionChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`px-4 py-2 rounded-full font-semibold text-sm transition-all duration-200 ${
        isSelected
          ? "bg-primary text-white shadow-md"
          : "bg-muted text-foreground border-2 border-transparent hover:border-primary"
      }`}
    >
      {label}
    </button>
  );
}
