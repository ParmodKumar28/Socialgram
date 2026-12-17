// Waits for the input to render, then focuses it with the cursor after its text
export const focusAtEnd = (ref) =>
  setTimeout(() => {
    const input = ref.current;
    if (!input) return;
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
  }, 50);
