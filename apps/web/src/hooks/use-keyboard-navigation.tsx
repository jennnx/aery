import { useEffect, useCallback } from "react";

type KeyboardNavProps<T> = {
  options: T[];
  selected: T | undefined;
  setSelected: (val: T) => void;
  onEnter: () => void;
};

/**
 * A custom hook to enable keyboard navigation for a list of options.
 * Supports up/down arrow keys for selection, letter keys (A-Z) to jump to
 * an option, and the Enter key to confirm a selection.
 *
 * @template T - The type of the options, which must be a string.
 * @param {T[]} props.options - The array of options to navigate through.
 * @param {T | undefined} props.selected - The currently selected option.
 * @param {(val: T) => void} props.setSelected - Callback to update the selected option.
 * @param {() => void} props.onEnter - Callback to execute when the Enter key is pressed on a selected option.
 */
export function useKeyboardNavigation<T extends string>({
  options,
  selected,
  setSelected,
  onEnter,
}: KeyboardNavProps<T>) {
  const handleKeyPress = useCallback(
    (e: KeyboardEvent) => {
      if (options.length === 0) {
        return;
      }
      const key = e.key.toUpperCase();

      // For letter keys A, B, C...
      if (key.length === 1 && key >= "A" && key <= "Z") {
        const optionIndex = key.charCodeAt(0) - "A".charCodeAt(0);
        if (optionIndex >= 0 && optionIndex < options.length) {
          setSelected(options[optionIndex]!);
          e.preventDefault();
        }
        return;
      }

      // For Arrow keys
      const currentIndex = selected ? options.indexOf(selected) : -1;
      if (e.key === "ArrowDown") {
        const nextIndex =
          currentIndex === -1 ? 0 : (currentIndex + 1) % options.length;
        setSelected(options[nextIndex]!);
        e.preventDefault();
      } else if (e.key === "ArrowUp") {
        const prevIndex =
          currentIndex <= 0
            ? options.length - 1
            : (currentIndex - 1) % options.length;
        setSelected(options[prevIndex]!);
        e.preventDefault();
      }

      if (e.key === "Enter") {
        if (selected) {
          onEnter();
          e.preventDefault();
        }
      }
    },
    [options, selected, setSelected, onEnter],
  );

  useEffect(() => {
    window.addEventListener("keydown", handleKeyPress);
    return () => window.removeEventListener("keydown", handleKeyPress);
  }, [handleKeyPress]);
}
